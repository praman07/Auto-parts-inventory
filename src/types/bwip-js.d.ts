declare module "bwip-js" {
  interface ToSvgOptions {
    bcid: string;
    text: string;
    scale?: number;
    height?: number;
    includetext?: boolean;
    textxalign?: "offleft" | "left" | "center" | "right" | "offright" | "justify";
    paddingwidth?: number;
    paddingheight?: number;
    backgroundcolor?: string;
  }
  const bwipjs: {
    toSVG(opts: ToSvgOptions): string;
  };
  export default bwipjs;
}
