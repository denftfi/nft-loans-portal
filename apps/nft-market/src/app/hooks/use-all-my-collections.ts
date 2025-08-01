import { useImpersonateAccount, useWeb3Context } from "@fantohm/shared-web3";
import { useEffect, useMemo, useState } from "react";
import { useLazyGetNftCollectionsQuery } from "../api/backend-api";
import { NftCollection } from "../types/backend-types";

/**
 * Hook to fetch all collections, including paginated results, from NftPort
 * @returns {NftCollection} All collections for the current wallet address
 */
export const useAllMyCollections = () => {
  const { address } = useWeb3Context();
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const [allCollections, setAllCollections] = useState<NftCollection[]>([]);
  const userAddress = isImpersonating ? impersonateAddress : address;

  // query loads collection data based on wallet address from opensea/nftport through the backend api
  const [triggerGetCollection] = useLazyGetNftCollectionsQuery();

  // create base query for collections
  const collectionsQuery = useMemo(() => ({ walletAddress: userAddress }), [userAddress]);

  // recursively get all collections
  const getCollections = async ({
    continuation = "",
    collectedData = [],
  }: { continuation?: string; collectedData?: NftCollection[] } = {}) => {
    triggerGetCollection({ ...collectionsQuery, continuation })
      .unwrap()
      .then((data) => {
        if (data.continuation) {
          getCollections({
            continuation: data.continuation,
            collectedData: [...collectedData, ...data.data],
          });
        } else {
          setAllCollections([...collectedData, ...data.data]);
        }
      })
      .catch((e) => console.warn("error getting collections", e));
  };

  // add collections to allCollections array and set continuation query param
  useEffect(() => {
    if (!userAddress || !collectionsQuery.walletAddress) return;
    getCollections();
    return () => {
      setAllCollections([]);
    };
  }, [userAddress, collectionsQuery.walletAddress]);

  return allCollections;
};
