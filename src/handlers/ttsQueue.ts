import {
	AudioPlayerStatus,
	createAudioResource,
	entersState,
	VoiceConnectionStatus,
} from "@discordjs/voice";
import { createReadStream, promises as fsPromises } from "fs";
import { ActiveGuildInstance, TtsQueueItem } from "../classes/ActiveGuildInstance";
import { logger } from "../classes/Logger";
import { getGuildInstance, getVoiceConnection } from "./connections";
import { GuildMember } from "discord.js";
import { ttsProvider } from "../services/tts";

async function deleteTempAudio(audioPath: string): Promise<void> {
	try {
		await fsPromises.unlink(audioPath);
	} catch (error) {
		logger.error("[ttsQueue] Unable to delete temp audio:", error);
	}
}

export async function ensureVoiceReady(member: GuildMember): Promise<ActiveGuildInstance> {
	const voiceChannel = member.voice.channel;
	if (!voiceChannel) {
		throw new Error("devi essere in un canale vocale.");
	}

	const guildInstance = getVoiceConnection(voiceChannel);
	if (!guildInstance) {
		throw new Error("impossibile creare la connessione vocale.");
	}

	const activeGuildInstance = member.guild
		? getGuildInstance(member.guild.id, true) as ActiveGuildInstance
		: null;
	if (!activeGuildInstance) {
		throw new Error("impossibile recuperare lo stato del server.");
	}

	await entersState(guildInstance, VoiceConnectionStatus.Ready, 20_000);

	if (!activeGuildInstance.player) {
		const newPlayer = activeGuildInstance.getNewPlayer();
		guildInstance.subscribe(newPlayer);
	}

	return activeGuildInstance;
}

export async function enqueueTts(
	guildInstance: ActiveGuildInstance,
	item: Omit<TtsQueueItem, "audioPath">
): Promise<number> {
	const audioPath = await ttsProvider.synthesize(item.text);
	guildInstance.ttsQueue.push({
		...item,
		audioPath,
	});
	void processTtsQueue(guildInstance);
	return guildInstance.ttsQueue.length;
}

export async function processTtsQueue(guildInstance: ActiveGuildInstance): Promise<void> {
	if (guildInstance.isProcessingQueue || !guildInstance.player) return;
	guildInstance.isProcessingQueue = true;

	while (guildInstance.ttsQueue.length > 0 && guildInstance.player) {
		const currentItem = guildInstance.ttsQueue[0];

		try {
			const resource = createAudioResource(createReadStream(currentItem.audioPath));
			guildInstance.player.play(resource);
			await entersState(guildInstance.player, AudioPlayerStatus.Playing, 10_000);
			await entersState(guildInstance.player, AudioPlayerStatus.Idle, 120_000);
		} catch (error) {
			logger.error("[ttsQueue] Playback error:", error);
		} finally {
			guildInstance.ttsQueue.shift();
			await deleteTempAudio(currentItem.audioPath);
		}
	}

	guildInstance.isProcessingQueue = false;
}
