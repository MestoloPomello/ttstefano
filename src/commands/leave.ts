import { ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { SlashCommandBuilder } from "discord.js";
import { destroyGuildInstance, getGuildInstance } from "../handlers/connections";

export const data = new SlashCommandBuilder()
	.setName("leave")
	.setDescription("Esce dal canale vocale.");

export async function execute(interaction: ChatInputCommandInteraction) {
	const guildId = interaction.guildId;

	if (!guildId || !getGuildInstance(guildId)) {
		await interaction.reply({
			content: "Non sono in nessun canale vocale.",
			flags: MessageFlags.Ephemeral,
		});
		return;
	}

	destroyGuildInstance(guildId);
	await interaction.reply({
		content: "Sono uscito dal canale vocale.",
		flags: MessageFlags.Ephemeral,
	});
}
