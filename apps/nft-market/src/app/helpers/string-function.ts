export const toFixedNumberString = (num: number, digits: number, base = 10) => {
  const pow = Math.pow(base || 10, digits);
  return (Math.round(num * pow) / pow).toString();
};

/**
 * Takes a string of numbers and trims off any trailing zeros
 * @param {string} value
 * @returns {string}
 *
 * @example
 * // returns "00001"
 * filterZeroDecimals("000010000");
 *
 * @example
 * // returns ""
 * filterZeroDecimals("0000000");
 */
export const filterZeroDecimals = (value: string) => {
  return value?.replace(/0*$/, "0");
};

/**
 * Take a string that represents a number, and provide a predictable
 * string representation back that does not use scientific notation.
 * @param {string} amount probably a number.toString() from an input or BigNumber
 * @returns {string}
 *
 * @example
 * // returns "0.0000000001"
 * ethValueToString("1e-10");
 * @example
 * // returns "1.0"
 * ethValueToString("1.0");
 */
export const ethValueToString = (amount: string) => {
  return amount?.indexOf("e-") >= 0 // is the amount string in scientific notation?
    ? // if so, convert back to a number, then to a string with 18 decimals, then trim the excess decimals off the end
      filterZeroDecimals(Number(amount).toFixed(18))
    : // if not, just return the string
      amount;
};
