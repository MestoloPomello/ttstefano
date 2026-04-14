// import {
//     ChatInputCommandInteraction,
//     GuildMember,
//     MessageFlags,
//     SlashCommandBuilder,
// } from "discord.js";
// import { ensureVoiceReady } from "../handlers/ttsQueue";
// import { logger } from "../classes/Logger";

// export const data = new SlashCommandBuilder()
//     .setName("join")
//     .setDescription("Entra nel canale attuale.");

// export async function execute(interaction: ChatInputCommandInteraction) {
//     try {
//         const currVoiceChannel = (interaction.member! as GuildMember).voice.channel;
//         if (!currVoiceChannel) throw new Error("non sei in un canale vocale.");

//         // await ensureVoiceReady(interaction.member as GuildMember);
//         await interaction.reply({
//             content: `Entrato in "${currVoiceChannel.name}".`,
//             flags: MessageFlags.Ephemeral,
//         });
//     } catch (error) {
// 		logger.error("Join command error:", error);
//         const content = `Errore: ${error instanceof Error ? error.message : error}`;
//         if (interaction.replied || interaction.deferred) {
//             await interaction.followUp({
//                 content,
//                 flags: MessageFlags.Ephemeral,
//             });
//             return;
//         }

//         await interaction.reply({
//             content,
//             flags: MessageFlags.Ephemeral,
//         });
//     }
// }


import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    CommandInteraction,
    GuildMember,
    SlashCommandBuilder,
} from "discord.js";
import { ActiveGuildInstance } from "../classes/ActiveGuildInstance";
import { getGuildInstance, getVoiceConnection } from "../handlers/connections";
import { logger } from "../classes/Logger";
import { replyOrFollowUp } from "../handlers/interactions";

export const data = new SlashCommandBuilder()
    .setName("join")
    .setDescription("Entra nel canale attuale.");

export async function execute(interaction: CommandInteraction) {
    try {
        const currVoiceChannel = (interaction.member! as GuildMember).voice.channel;
        if (!currVoiceChannel) throw "non sei in un canale vocale.";

		const guildId: string | undefined = (interaction.member! as GuildMember)?.voice?.channel?.guild?.id;
        if (!guildId) {
            throw "questo comando non funziona in privato.";
        }
        const guildInstance: ActiveGuildInstance = getGuildInstance(guildId, true)!; 

        const voiceConnection = getVoiceConnection(currVoiceChannel)!;
        const newPlayer = guildInstance.getNewPlayer();
        guildInstance.player = newPlayer;
        voiceConnection.subscribe(newPlayer);
        voiceConnection.on('error', error => {
            throw error;
        });

        const disconnectBtn = new ButtonBuilder()
            .setCustomId("disconnectBtn")
            .setLabel("Disconnetti")
            .setStyle(ButtonStyle.Danger);

        const replyRow = new ActionRowBuilder<ButtonBuilder>().addComponents(disconnectBtn);
        await replyOrFollowUp(interaction, {
            content: `Entrato in "${currVoiceChannel.name}".`,
            components: [replyRow],
        });
    } catch (error) {
		logger.error("Join command error:", error);
        await replyOrFollowUp(interaction, {
            content: `Errore: ${error}`
        });
    }
}