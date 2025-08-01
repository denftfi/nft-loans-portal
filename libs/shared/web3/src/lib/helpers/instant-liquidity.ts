import { NetworkIds, networks } from "../networks";

export const getInstantLiquidityAddress = (network: NetworkIds) => {
  const address = networks[network].addresses["INSTANT_LIQUIDITY_ADDRESS"] || "";

  return address;
};
