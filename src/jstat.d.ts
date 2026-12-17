declare module "jstat" {
  interface Family {
    pdf(x: number, ...parameters: number[]): number;
    cdf(x: number, ...parameters: number[]): number;
    inv(p: number, ...parameters: number[]): number;
  }
  const jStat: {
    normal: Family;
    studentt: Family;
    chisquare: Family;
    binomial: Family;
    poisson: Family;
  };
  export default jStat;
}
