import { getLendingAddressConfig, NftPermStatus } from "@fantohm/shared-web3";
import { createSelector } from "@reduxjs/toolkit";
import { RootState } from "..";
import { desiredNetworkId } from "../../constants/network";
import { Asset } from "../../types/backend-types";

const selectNftPerm: (state: RootState) => NftPermStatus = (state: RootState) =>
  state.wallet.nftPermStatus;

const selectNftPermAsset = (state: RootState, asset: Asset) => asset;

const selectNftPermContract = (
  state: RootState,
  item: {
    asset: Asset;
    contractAddress: string;
  }
) => item;

export const selectNftPermFromAsset = createSelector(
  [selectNftPerm, selectNftPermAsset],
  (nftPerms, asset) =>
    nftPerms[
      `${
        asset.tokenId
      }:::${asset.assetContractAddress?.toLowerCase()}:::${getLendingAddressConfig(
        desiredNetworkId
      ).currentVersion?.toLowerCase()}`
    ]
);

export const selectNftPermToContract = createSelector(
  [selectNftPerm, selectNftPermContract],
  (nftPerms, { asset, contractAddress }) =>
    nftPerms[
      `${
        asset.tokenId
      }:::${asset.assetContractAddress?.toLowerCase()}:::${contractAddress?.toLowerCase()}`
    ]
);
