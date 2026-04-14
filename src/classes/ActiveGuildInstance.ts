import {
	AudioPlayer,
	createAudioPlayer,
	VoiceConnection
} from "@discordjs/voice";

export type TtsQueueItem = {
	audioPath: string;
	requestedBy: string;
	text: string;
};

export class ActiveGuildInstance {
	public voiceConnection: VoiceConnection | null;
	public disconnectTimeout: NodeJS.Timeout | null;
	public player: AudioPlayer | null;
	public ttsQueue: TtsQueueItem[];
	public isProcessingQueue: boolean;

	constructor() {
		this.voiceConnection = null;
		this.disconnectTimeout = null;
		this.player = null;
		this.ttsQueue = [];
		this.isProcessingQueue = false;
	}

	destroyPlayer(): void {
		if (!this.player) return;
		this.player.stop();
		this.player.removeAllListeners();
		this.player = null;
	}

	getNewPlayer(): AudioPlayer {
		this.destroyPlayer();
		this.player = createAudioPlayer();
		return this.player;
	}

	destroyVoiceConnection(): void {
		if (!this.voiceConnection) return;
		this.destroyPlayer();
		this.voiceConnection.removeAllListeners();
		this.voiceConnection.destroy();
		this.voiceConnection = null;
		this.ttsQueue = [];
		this.isProcessingQueue = false;
	}
}
