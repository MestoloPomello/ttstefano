import { execFile } from "child_process";
import { randomUUID } from "crypto";
import { existsSync, mkdirSync } from "fs";
import { join } from "path";
import { promisify } from "util";
import { TtsProvider, TtsSynthesisOptions } from "../TtsProvider";

const execFileAsync = promisify(execFile);
const TTS_OUTPUT_DIR = join(process.cwd(), "data", "tts");

function escapePowerShellString(value: string): string {
	return value.replace(/'/g, "''");
}

export class WindowsTtsProvider implements TtsProvider {
	constructor() {
		if (!existsSync(TTS_OUTPUT_DIR)) {
			mkdirSync(TTS_OUTPUT_DIR, { recursive: true });
		}
	}

	async synthesize(text: string, options?: TtsSynthesisOptions): Promise<string> {
		const outputPath = join(TTS_OUTPUT_DIR, `${randomUUID()}.wav`);
		const escapedText = escapePowerShellString(text);
		const escapedPath = escapePowerShellString(outputPath);
		const escapedVoiceName = options?.voiceName
			? escapePowerShellString(options.voiceName)
			: "";

		const command = [
			"Add-Type -AssemblyName System.Speech",
			"$speaker = New-Object System.Speech.Synthesis.SpeechSynthesizer",
			escapedVoiceName ? `$speaker.SelectVoice('${escapedVoiceName}')` : "",
			`$speaker.SetOutputToWaveFile('${escapedPath}')`,
			`$speaker.Speak('${escapedText}')`,
			"$speaker.Dispose()",
		].filter(Boolean).join("; ");

		await execFileAsync("powershell.exe", [
			"-NoProfile",
			"-NonInteractive",
			"-Command",
			command,
		]);

		return outputPath;
	}
}
