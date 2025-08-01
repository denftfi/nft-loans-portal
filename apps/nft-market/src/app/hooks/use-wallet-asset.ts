import { useWeb3Context } from "@fantohm/shared-web3";
import { useSelector } from "react-redux";
import { RootState } from "../store";
import { Asset } from "../types/backend-types";
import { selectAssetByAddress } from "../store/selectors/asset-selectors";
import { useGetNftAssetQuery } from "../api/backend-api";

export const useWalletAsset = (
  contractAddress: string,
  tokenId: string
): Asset | null => {
  const asset = useSelector((state: RootState) =>
    selectAssetByAddress(state, { tokenId, contractAddress })
  );
  const { address } = useWeb3Context();
  // load asset data from nftport
  useGetNftAssetQuery(
    {
      tokenId,
      contractAddress,
    },
    { skip: !!asset || !address }
  );

  return asset ?? ({} as Asset);
};
