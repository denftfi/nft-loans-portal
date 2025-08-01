import { NetworkIds, networks } from "../networks";

export const getLiqdRentalVaultAddress = (network: NetworkIds) => {
  const addresses = networks[network].LIQD_RENTAL_VAULT_ADDRESSES || [];

  return {
    addresses,
    currentVersion: addresses.length > 0 ? addresses[addresses.length - 1] : "",
  };
};
