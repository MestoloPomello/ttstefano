export type TtsSynthesisOptions = {
	voiceName?: string;
};

export interface TtsProvider {
	synthesize(text: string, options?: TtsSynthesisOptions): Promise<string>;
}
