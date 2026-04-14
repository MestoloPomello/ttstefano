import { ChatInputCommandInteraction, GuildMember, MessageFlags, SlashCommandBuilder } from "discord.js";
import { logger } from "../classes/Logger";
import { enqueueTts, ensureVoiceReady } from "../handlers/ttsQueue";

export const data = new SlashCommandBuilder()
	.setName("tts")
	.setDescription("Legge un testo nel canale vocale.")
	.addStringOption((option) =>
		option
			.setName("testo")
			.setDescription("Il testo da leggere")
			.setRequired(true)
			.setMaxLength(300)
	);

export async function execute(interaction: ChatInputCommandInteraction) {
	try {
		const member = interaction.member as GuildMember;
		const text = interaction.options.getString("testo", true).trim();

		if (!text) {
			throw new Error("devi scrivere un testo da leggere.");
		}

        if (member.id !== process.env.OWNER_ID) {
            throw new Error("SOLO LO STEFA HEHE");
        }

		await interaction.deferReply({ flags: MessageFlags.Ephemeral });
		const guildInstance = await ensureVoiceReady(member);
		const queueLength = await enqueueTts(guildInstance, {
			requestedBy: interaction.user.id,
			text,
		});

		await interaction.editReply({
			content: queueLength > 1
				? `Messaggio aggiunto alla coda. Posizione: ${queueLength}.`
				: "Messaggio inviato al canale vocale.",
		});
	} catch (error) {
		logger.error("[tts] Error:", error);
		const content = `Errore: ${error instanceof Error ? error.message : error}`;
		if (interaction.deferred || interaction.replied) {
			await interaction.editReply({ content });
		} else {
			await interaction.reply({
				content,
				flags: MessageFlags.Ephemeral,
			});
		}
	}
}
