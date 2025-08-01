import {
  checkNftPermission,
  requestNftPermission,
  useWeb3Context,
} from "@fantohm/shared-web3";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../store";
import { selectNftPermFromAsset } from "../store/selectors/wallet-selectors";
import { Asset } from "../types/backend-types";

type UseNftPermissionProps = {
  asset: Asset;
};

export const useNftPermission = ({ asset }: UseNftPermissionProps) => {
  const dispatch: AppDispatch = useDispatch();
  const { chainId, address, provider } = useWeb3Context();
  const hasPermission = useSelector((state: RootState) =>
    selectNftPermFromAsset(state, asset)
  );
  const { checkPermStatus, requestPermStatus } = useSelector(
    (state: RootState) => state.wallet
  );

  const isOwner = useMemo(() => {
    return address?.toLowerCase() === asset?.owner?.address?.toLowerCase();
  }, [asset, address]);

  // check the contract to see if we have perms already
  useEffect(() => {
    if (chainId && address && asset.assetContractAddress && provider && isOwner) {
      dispatch(
        checkNftPermission({
          networkId: chainId,
          provider,
          walletAddress: address,
          assetAddress: asset.assetContractAddress,
          tokenId: asset.tokenId,
        })
      );
    }
  }, [chainId, address, asset.assetContractAddress]);

  // request permission to access the NFT from the contract
  const requestPermission = useCallback(() => {
    if (chainId && address && asset.assetContractAddress && provider) {
      dispatch(
        requestNftPermission({
          networkId: chainId,
          provider,
          walletAddress: address,
          assetAddress: asset.assetContractAddress,
          tokenId: asset.tokenId,
        })
      );
    }
  }, [chainId, address, asset.assetContractAddress]);

  return {
    hasPermission,
    requestPermission,
    isRequestPending: requestPermStatus === "loading",
    isCheckPending: checkPermStatus === "loading",
  };
};
