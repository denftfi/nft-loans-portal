import { NetworkIds, networks } from "../networks";

export const getAuctionAddress = (network: NetworkIds) => {
  const address = networks[network].addresses["AUCTION_ADDRESS"] || "";

  return address;
};
