import {
  Avatar,
  Badge,
  Box,
  CircularProgress,
  Icon,
  styled,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import SearchIcon from "@mui/icons-material/Search";
import { RefObject, useEffect, useMemo, useRef, useState } from "react";
import {
  Asset,
  AssetStatus,
  Collection,
  LoanStatus,
  NftCollection,
} from "../../../types/backend-types";
import { useSelector } from "react-redux";
import { RootState } from "../../../store";
import {
  useGetLoansQuery,
  useLazyGetCollectionsQuery,
  useLazyGetNftAssetsQuery,
} from "../../../api/backend-api";
import { Link } from "react-router-dom";
import { useImpersonateAccount, useWeb3Context } from "@fantohm/shared-web3";
import { selectAssetsByQuery } from "../../../store/selectors/asset-selectors";
import { useAllMyCollections } from "../../../hooks/use-all-my-collections";

export const StyledTextField = styled(TextField)(() => ({
  marginBottom: "25px",
  width: "100%",
  borderRadius: "30px",
  border: "3px solid rgba(0,0,0,0.1)",
  "& .MuiOutlinedInput-root": {
    borderRadius: "30px",
  },
  "& .close:hover": {
    cursor: "pointer",
  },
}));

export interface AssetSearchProps {
  setCollection: (collection: Collection) => void;
  keyword: string;
  setKeyword: (keyword: string) => void;
}

export const BorrowerAssetSearch = ({
  setCollection,
  keyword,
  setKeyword,
}: AssetSearchProps): JSX.Element => {
  const { address } = useWeb3Context();
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const userAddress = isImpersonating ? impersonateAddress : address;

  // component state
  const ref = useRef<HTMLElement>(null);
  const [isFocus, setIsFocus] = useState(false);
  const [isDropdown, setIsDropdown] = useState(false);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [collections, setCollections] = useState<(Collection & { ownedCount: number })[]>(
    []
  );
  // get all collections from nftport even beyond pagination
  const allOwnedCollections = useAllMyCollections();
  // query loads collection data from database wallet address with optional keyword
  const [triggerCollections, searchedCollections] = useLazyGetCollectionsQuery();
  // query loads data from nftport through the backend api
  const [triggerAssets, searchedAssets] = useLazyGetNftAssetsQuery();
  // query loads loan data where status is Active from specific wallet address
  const { data: loans } = useGetLoansQuery(
    {
      skip: 0,
      take: 50,
      walletAddress: userAddress,
      status: LoanStatus.Active,
    },
    { skip: !userAddress }
  );
  // get assets in escrow from loan data
  // todo: can a loan be active and have an asset status that is not locked?
  const assetsInEscrow = useMemo(
    () =>
      loans
        ?.map((loan) => loan?.assetListing?.asset)
        .filter((asset) => asset?.status === AssetStatus.Locked) || [],
    [loans]
  );

  // selectors look at the redux store to get data
  const themeType = useSelector((state: RootState) => state.theme.mode);
  // asset data is added to store when triggerAssets is triggered
  const myAssets = useSelector((state: RootState) =>
    selectAssetsByQuery(state, { wallet: userAddress })
  );

  /**
   * triggerAssets gets called, which loads data into the store
   * the store data is selected by the selector into myAssets
   * myAssets is filtered to remove assets that are in escrow
   * or assets that are not in the collections that are returned from the backend api
   * */
  const filteredAssets = useMemo(
    () =>
      myAssets.filter((asset) => {
        return (
          // not in escrow
          asset.status !== AssetStatus.Locked &&
          // in collection
          collections.findIndex(
            (collection) =>
              asset.assetContractAddress?.toLowerCase() ===
              collection.contractAddress?.toLowerCase()
          ) !== -1
        );
      }),
    [myAssets, collections]
  );

  // onchange event handler for the search input
  const onChangeKeyword = (value: string) => {
    setKeyword(value);
  };

  // if the keyword is changed and it is not empty then trigger reload collection data
  useEffect(() => {
    if (keyword !== "") {
      triggerCollections({
        keyword,
      });
    } else {
      setAssets([]);
      setCollections([]);
    }
  }, [keyword]);

  /**
   * searchedCollections - collection data from collection table in database
   * allOwnedCollections - collection data from opensea/nftport through the backend api
   *
   * Whenever searchedCollections.data, searchedCollections.fulfilledTimeStamp,
   * or searchedOwnedCollections.data update
   * 1. if keyword is a 0x address filter results on contract address
   * 2. Merge the collection data from the backend api and the opensea/nftport api
   * 3. Filter out collections that are not owned by the user
   * 4. Sort the collections by ownedCount
   * 5. Run assets query for each collection to get the assets
   */
  useEffect(() => {
    if (!searchedCollections.isSuccess) return;
    if (!allOwnedCollections) return;

    // from the if the input is a 0x address then filter on contract address
    const filteredCollections = (() => {
      if (keyword?.toLowerCase()?.substring(0, 2) === "0x") {
        return searchedCollections.data.filter((item) =>
          item.contractAddress?.toLowerCase().includes(keyword?.toLowerCase())
        );
      }
      return searchedCollections.data.filter((item) => item.verified);
    })();

    // return usable collection information
    const returnCollections = filteredCollections
      ?.map((item) => {
        // find the corresponding collection data from nftport/opensea
        const _collection =
          allOwnedCollections.find(
            (sub) =>
              sub.contractAddress?.toLowerCase() === item.contractAddress?.toLowerCase()
          ) || ({} as NftCollection);
        // combine and return the needed data
        return {
          ...item,
          imageUrl: _collection.imageUrl || item.imageUrl,
          slug: _collection.slug || item.slug,
          name: _collection.name || item.name,
          contractAddress: _collection.contractAddress || item.contractAddress,
          ownedCount:
            _collection.numNftsOwned +
            assetsInEscrow.filter(
              (asset) => asset.assetContractAddress === item.contractAddress
            ).length,
        };
      })
      // remove collections that have no owned assets
      .filter((item) => item.ownedCount > 0)
      // sort by number owned
      .sort((a, b) => {
        return b.ownedCount - a.ownedCount;
      })
      .slice(0, 3);

    setCollections(returnCollections);

    if (returnCollections.length > 0) {
      for (let i = 0; i < returnCollections.length; i++) {
        triggerAssets({
          limit: 3,
          walletAddress: userAddress,
          contractAddress: returnCollections[i].contractAddress,
        });
      }
    } else {
      setAssets([]);
    }
  }, [
    searchedCollections.data,
    searchedCollections.fulfilledTimeStamp,
    allOwnedCollections,
    triggerAssets,
  ]);

  useEffect(() => {
    if (!searchedAssets.isSuccess) return;

    const assets =
      collections.length > 0 ? filteredAssets.filter((_, index) => index <= 2) : [];

    if (assets.length < 3) {
      for (let i = 0; i < assetsInEscrow.length && assets.length < 3; i++) {
        const asset = assetsInEscrow[i];
        if (
          collections.find(
            (collection) => collection.contractAddress === asset.assetContractAddress
          )
        ) {
          assets.push(asset);
        }
      }
    }

    setAssets(assets);
  }, [searchedAssets, searchedAssets.fulfilledTimeStamp]);

  const handleClickOutside = () => {
    setIsDropdown(false);
  };

  useOnClickOutside(ref, handleClickOutside);

  return (
    <Box sx={{ position: "relative" }} ref={ref}>
      <StyledTextField
        value={keyword}
        onChange={(e) => onChangeKeyword(e.target.value)}
        onFocus={() => {
          setIsFocus(true);
          setIsDropdown(true);
        }}
        onBlur={() => setIsFocus(false)}
        placeholder="Search for an item or collection"
        InputProps={{
          startAdornment: (
            <Icon component={SearchIcon} color={isFocus ? "primary" : "disabled"} />
          ),
          endAdornment:
            keyword.length > 0 ? (
              <Icon
                component={CloseIcon}
                onClick={() => onChangeKeyword("")}
                className="close"
                style={{
                  border: "1px solid #e0dcd9",
                  borderRadius: "50%",
                  padding: "4px",
                  width: "30px",
                  height: "30px",
                }}
              />
            ) : null,
        }}
      />
      {isDropdown &&
        (searchedCollections.isFetching ||
          (collections && collections?.length > 0) ||
          searchedAssets.isFetching ||
          (assets && assets?.length > 0)) && (
          <Box
            sx={{
              position: "absolute",
              top: "70px",
              padding: "40px 28px 20px 28px",
              zIndex: "10",
              width: "100%",
              borderRadius: "20px",
              maxHeight: "350px",
              overflow: "auto",
              background: `${themeType === "light" ? "white" : "black"}`,
              boxShadow: "4px 14px 12px 20px #7e9aa926",
            }}
          >
            {(searchedCollections.isFetching ||
              (collections && collections?.length > 0)) && (
              <Typography>Collections</Typography>
            )}
            {searchedCollections.isFetching && (
              <Box className="flex fr fj-c">
                <CircularProgress
                  sx={{
                    margin: "20px",
                    width: "30px !important",
                    height: "30px !important",
                  }}
                />
              </Box>
            )}
            {!searchedCollections.isFetching &&
              collections &&
              collections.length > 0 &&
              collections?.slice(0, 3).map((collection) => {
                return (
                  <Box
                    key={collection.contractAddress}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      padding: "10px 16px",
                      margin: "10px 0px",
                      boxShadow: "0px 0px 20px 3px #7e9aa926",
                      borderRadius: "10px",
                      background: `${themeType === "light" ? "white" : "black"}`,
                      cursor: "pointer",
                    }}
                    onClick={() => {
                      setIsDropdown(false);
                      setCollection(collection);
                    }}
                  >
                    <Badge
                      badgeContent={collection.ownedCount}
                      color="secondary"
                      overlap="circular"
                      componentsProps={{
                        badge: {
                          style: {
                            boxShadow: "0 0 10px rgba(0,0,0,0.2)",
                          },
                        },
                      }}
                    >
                      <Avatar
                        src={collection.imageUrl}
                        sx={{
                          borderRadius: "50px",
                          border: "3px solid #fff",
                          boxShadow: "0 0 10px rgba(0,0,0,0.2)",
                          margin: "0 10px 0 0",
                          height: "60px",
                          width: "60px",
                        }}
                      />
                    </Badge>
                    <span style={{ fontSize: "0.8rem", fontWeight: "bold" }}>
                      {collection.name}
                    </span>
                  </Box>
                );
              })}
            {(searchedAssets.isFetching || (assets && assets?.length > 0)) && (
              <Typography sx={{ marginBottom: "10px" }}>Items</Typography>
            )}
            {searchedAssets.isFetching && (
              <Box className="flex fr fj-c">
                <CircularProgress
                  sx={{
                    margin: "20px",
                    width: "30px !important",
                    height: "30px !important",
                  }}
                />
              </Box>
            )}
            {!searchedAssets.isFetching &&
              assets &&
              assets?.slice(0, 3).map((asset, index) => {
                return (
                  <Link
                    to={`/asset/${asset.assetContractAddress}/${asset.tokenId}`}
                    key={`${asset.assetContractAddress}-${asset.name}-${index}`}
                  >
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        padding: "10px 16px",
                        margin: "10px 0px",
                        boxShadow: "0px 0px 20px 3px #7e9aa926",
                        borderRadius: "10px",
                        background: `${themeType === "light" ? "white" : "black"}`,
                        cursor: "pointer",
                        color: `${themeType === "light" ? "black" : "white"}`,
                      }}
                    >
                      <Avatar
                        src={asset.imageUrl || asset.frameUrl || asset.thumbUrl || ""}
                        sx={{
                          borderRadius: "50px",
                          border: "3px solid #fff",
                          boxShadow: "0 0 10px rgba(0,0,0,0.2)",
                          margin: "0 10px 0 0",
                          height: "60px",
                          width: "60px",
                        }}
                      />
                      <Box sx={{ display: "flex", flexDirection: "column" }}>
                        <span style={{ fontSize: "0.8rem", fontWeight: "bold" }}>
                          {asset.name}
                        </span>
                        <span
                          style={{
                            fontSize: "0.8rem",
                            opacity: "0.8",
                          }}
                        >
                          {
                            collections?.find(
                              (item) =>
                                item.contractAddress === asset.assetContractAddress
                            )?.name
                          }
                        </span>
                      </Box>
                    </Box>
                  </Link>
                );
              })}
          </Box>
        )}
      {isDropdown &&
        keyword &&
        !searchedCollections.isFetching &&
        (!collections || collections?.length === 0) &&
        !searchedAssets.isFetching &&
        (!assets || assets?.length === 0) && (
          <Box
            sx={{
              position: "absolute",
              top: "60px",
              padding: "40px 28px 20px 28px",
              zIndex: "10",
              width: "100%",
              borderRadius: "20px",
              background: `${themeType === "light" ? "white" : "black"}`,
              boxShadow: "0px 0px 12px 0px #7e9aa926",
            }}
          >
            <Typography>No items</Typography>
          </Box>
        )}
    </Box>
  );
};

export default BorrowerAssetSearch;

function useOnClickOutside(
  ref: RefObject<HTMLElement>,
  handler: (event: MouseEvent) => void
) {
  useEffect(() => {
    const listener = (event: any) => {
      if (!ref.current || ref.current.contains(event.target)) {
        return;
      }
      handler(event);
    };
    document.addEventListener("mousedown", listener);
    document.addEventListener("touchstart", listener);
    return () => {
      document.removeEventListener("mousedown", listener);
      document.removeEventListener("touchstart", listener);
    };
  }, [ref]);
}
