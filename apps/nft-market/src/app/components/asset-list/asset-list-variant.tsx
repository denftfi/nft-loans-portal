import {
  Box,
  CircularProgress,
  IconButton,
  Link,
  Popover,
  SxProps,
  Theme,
  Tooltip,
  Typography,
} from "@mui/material";
import { Asset, AssetStatus, Listing, OfferStatus } from "../../types/backend-types";
import InfiniteScroll from "react-infinite-scroll-component";
import React, { useCallback, useMemo, useState } from "react";
import styled from "@emotion/styled";
import { BoltOutlined, Verified as VerifiedIcon } from "@mui/icons-material";
import PreviewImage from "./preview-image/preview-image";
import {
  useGetCOffersQuery,
  useGetCollectionsQuery,
  useGetNftAssetQuery,
} from "../../api/backend-api";
import { useSelector } from "react-redux";
import { RootState } from "../../store";
import { selectListingFromAsset } from "../../store/selectors/listing-selectors";
import { useTermDetails } from "../../hooks/use-term-details";
import { isDev, prettifySeconds, useWeb3Context } from "@fantohm/shared-web3";
import MoreHorizOutlinedIcon from "@mui/icons-material/MoreHorizOutlined";
import searchDark from "../../../assets/icons/search-dark.svg";
import search from "../../../assets/icons/search.svg";
import refreshDark from "../../../assets/icons/refresh-dark.svg";
import refresh from "../../../assets/icons/refresh.svg";
import etherScanDark from "../../../assets/icons/etherscan-dark.svg";
import etherScan from "../../../assets/icons/etherscan.svg";
import grayArrowRightUp from "../../../assets/icons/gray-arrow-right-up.svg";
import openSea from "../../../assets/icons/opensea-icon.svg";
import { formatCurrency } from "@fantohm/shared-helpers";
import { getSymbolFromAddress } from "../../helpers/erc20Currency";
import ListAsCollateral from "../list-as-collateral/list-as-collateral";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import style from "./lender-asset/lender-asset.module.scss";
import If from "../../helpers/If";

export interface AssetListVariantProps {
  allAssetsCount: number;
  assets: Asset[];
  listings?: Listing[];
  type: "lend" | "borrow" | "rent" | "loan";
  address?: string;
  sx?: SxProps<Theme>;
  fetchData?: () => any;
  hasMore?: boolean;
}

const imageSize = "4rem";

const InfiniteScrollVariant = styled(InfiniteScroll)`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const AssetListVariantGrid = styled.div`
  display: grid;
  align-items: center;
  justify-content: center;
  gap: 1rem;
  padding: 1rem;
`;

const AssetListVariantLendGrid = styled(AssetListVariantGrid)`
  grid-template-columns: ${imageSize} 2fr 1fr 1fr 1fr 1fr 0.5fr;
`;

const AssetListVariantBorrowGrid = styled(AssetListVariantGrid)`
  grid-template-columns: ${imageSize} 2fr 1fr 1fr 0.5fr;
`;

const AssetListVariantItem = styled(AssetListVariantGrid)`
  border-radius: 28px;

  body.darkTheme & {
    background: rgba(0, 0, 0, 0.4);
  }

  body.lightTheme & {
    background: white;
  }
`;

const AssetListVariantLendItem = styled(AssetListVariantItem)`
  grid-template-columns: ${imageSize} 2fr 1fr 1fr 1fr 1fr 0.5fr;
`;

const AssetListVariantBorrowItem = styled(AssetListVariantItem)`
  grid-template-columns: ${imageSize} 2fr 1fr 1fr 0.5fr;
`;

const AssetName = styled.div`
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  font-size: 1rem;

  body.darkTheme & {
    color: white;
  }

  body.lightTheme & {
    color: black;
  }
`;

const MoreIconButton = styled(IconButton)`
  padding: 0.25rem 1rem;
  border-radius: 500px;
  box-shadow: 0.125rem 0.125rem 1rem rgba(0, 0, 0, 0.1);
  color: black;

  &[theme-type="dark"] {
    color: white;
    background: rgba(255, 255, 255, 0.1);
  }
`;

const CollectionNameWrapper = styled.span`
  display: flex;
  overflow: hidden;
  align-items: center;
  gap: 0.25rem;

  color: #273efe;

  svg {
    font-size: 1rem;
  }
`;

const CollectionName = styled.span`
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  max-width: fit-content;
`;

type AssetTemplateProps = {
  asset: Asset;
  listing?: Listing;
  type: "lend" | "borrow" | "rent" | "loan";
};

const AssetTemplate = ({ asset, listing, type }: AssetTemplateProps): JSX.Element => {
  const { address } = useWeb3Context();
  const [addressToRefresh, setAddressToRefresh] = useState<string>("");
  const [tokenIdToRefresh, setTokenIdToRefresh] = useState<string>("");
  const listingData = useSelector((state: RootState) =>
    selectListingFromAsset(state, asset)
  );
  const realListing = useMemo(
    () => (type === "loan" ? listing! : listingData),
    [listingData, listing, type]
  );
  const realTerm = useMemo(
    () => realListing?.loan?.term || realListing?.term,
    [realListing]
  );

  const { interestAmount } = useTermDetails(realTerm);
  const [flagMoreDropDown, setFlagMoreDropDown] = useState<null | HTMLElement>(null);
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const [dialogOpen, setDialogOpen] = useState(false);

  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, realTerm?.currencyAddress || "")
  );

  const statusText = useMemo(() => {
    if (!asset) {
      return "Unlisted";
    }
    switch (asset.status) {
      case AssetStatus.New:
      case AssetStatus.Ready:
        return "Unlisted";
      case AssetStatus.Listed:
        return "Listed";
      case AssetStatus.Locked:
        return "Escrow";
      case AssetStatus.Rentable:
        return "Rentable";
      case AssetStatus.InRent:
        if (asset.owner.address?.toLowerCase() === address?.toLowerCase()) {
          return "Rent In";
        } else {
          return "Rent Out";
        }
      default:
        return;
    }
  }, [asset]);

  const { data: collections } = useGetCollectionsQuery({
    contractAddress: asset.assetContractAddress,
  });
  const collection = (collections || []).length > 0 ? collections![0] : null;

  const { data: coffers } = useGetCOffersQuery({
    contractAddresses: asset.assetContractAddress,
    isActive: true,
  });

  const viewLinks = [
    {
      startIcon: themeType === "dark" ? searchDark : search,
      alt: "Search",
      title: "View Listing",
      url: `/asset/${asset.assetContractAddress}/${asset.tokenId}`,
      endIcon: null,
      isSelfTab: true,
    },
    {
      startIcon: themeType === "dark" ? refreshDark : refresh,
      alt: "Refresh",
      title: "Refresh Metadata",
      endIcon: null,
      isSelfTab: true,
    },
    {
      startIcon: themeType === "dark" ? etherScanDark : etherScan,
      alt: "EtherScan",
      title: "View on Etherscan",
      url: `https://${isDev ? "goerli." : ""}etherscan.io/token/${
        asset?.assetContractAddress
      }?a=${asset?.tokenId}`,
      endIcon: grayArrowRightUp,
      isSelfTab: false,
    },
    {
      startIcon: openSea,
      alt: "OpenSea",
      title: "View on OpenSea",
      url: `${
        !isDev
          ? "https://opensea.io/assets/ethereum/"
          : "https://testnets.opensea.io/assets/goerli/"
      }${asset.assetContractAddress}/${asset.tokenId}`,
      endIcon: grayArrowRightUp,
      isSelfTab: false,
    },
  ];

  const refreshMetaData = () => {
    setAddressToRefresh(asset.assetContractAddress);
    setTokenIdToRefresh(asset.tokenId);
  };

  const openMoreDropDown = (event: React.MouseEvent<HTMLButtonElement>) => {
    setFlagMoreDropDown(event.currentTarget);
  };

  const onListDialogClose = () => setDialogOpen(false);

  const handleCOffer = () => setDialogOpen(true);

  const { data: metaDataResponse } = useGetNftAssetQuery(
    {
      contractAddress: addressToRefresh,
      tokenId: tokenIdToRefresh,
    },
    { skip: !addressToRefresh || !tokenIdToRefresh }
  );

  if (!asset) {
    return <h3>Loading...</h3>;
  }

  const preview = asset.tokenId ? (
    <PreviewImage
      asset={asset}
      metaDataResponse={metaDataResponse}
      sx={{
        width: imageSize,
        height: imageSize,
        borderRadius: "14px",
        img: {
          position: "relative",
        },
      }}
    />
  ) : null;

  const linkProps = {
    href: `/asset/${asset.assetContractAddress}/${asset.tokenId}`,
    style: { textDecoration: "none", cursor: "pointer" },
    target: `_self`,
  };

  if (asset && type === "borrow") {
    return (
      <AssetListVariantBorrowItem>
        {preview ?? <div />}
        <Link {...linkProps} sx={{ overflow: "hidden" }}>
          <CollectionNameWrapper>
            <CollectionName>
              {(collection?.name || asset.collection?.name) ?? ""}
            </CollectionName>
            {asset.collection?.verified ? <VerifiedIcon /> : ""}
          </CollectionNameWrapper>
          <AssetName>{asset.name}</AssetName>
        </Link>
        <If
          condition={
            !!(
              collection &&
              collection.bestOffer > 0 &&
              asset.status !== AssetStatus.Locked
            )
          }
        >
          <>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "200px",
                background: "#006a4e",
                color: "white",
                cursor: "pointer",
                padding: "0.2rem 1rem 0.2rem 0.3rem",
                fontSize: "0.8rem",
              }}
              onClick={handleCOffer}
            >
              <BoltOutlined sx={{ color: "gold" }} fontSize="small" />
              <div>
                <div>
                  {collection?.bestOffer}{" "}
                  {getSymbolFromAddress(collection?.bestOfferCurrency || "wETH")}
                </div>
                <div>available</div>
              </div>
            </Box>
            <Link {...linkProps}>{statusText}</Link>
          </>
        </If>
        <If
          condition={
            !(collection && collection.bestOffer && asset.status !== AssetStatus.Locked)
          }
        >
          <>
            <Link {...linkProps} />
            <Link {...linkProps}>{statusText}</Link>
          </>
        </If>
        <div>
          <MoreIconButton
            theme-type={themeType}
            aria-haspopup="true"
            aria-expanded={flagMoreDropDown ? "true" : undefined}
            onClick={openMoreDropDown}
          >
            <MoreHorizOutlinedIcon />
          </MoreIconButton>
          <Popover
            id="moreDropDown"
            open={Boolean(flagMoreDropDown)}
            anchorEl={flagMoreDropDown}
            onClose={() => setFlagMoreDropDown(null)}
            anchorOrigin={{
              vertical: "bottom",
              horizontal: "left",
            }}
            disableScrollLock={true}
          >
            {viewLinks.map((link, index) => (
              <Link
                key={`title-links-${index}`}
                href={link.url}
                style={{ textDecoration: "none", cursor: "pointer" }}
                target={`${link.isSelfTab ? "_self" : "_blank"}`}
                onClick={() => {
                  if (link.alt === "Refresh") refreshMetaData();
                  setFlagMoreDropDown(null);
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    mb: `${index === viewLinks.length - 1 ? "0" : "15px"}`,
                  }}
                >
                  <Box sx={{ display: "flex" }}>
                    <img
                      src={link.startIcon}
                      style={{ width: "20px", marginRight: "10px" }}
                      alt={link.alt}
                    />
                    <Typography
                      variant="h6"
                      style={{
                        fontWeight: "normal",
                        fontSize: "1em",
                        textAlign: "center",
                        color: `${themeType === "light" ? "black" : "white"}`,
                      }}
                    >
                      {link.title}
                    </Typography>
                  </Box>
                  {link?.endIcon && (
                    <Box sx={{ ml: "7px", mt: "-2px" }}>
                      <img src={link.endIcon} style={{ width: "9px" }} alt={link.alt} />
                    </Box>
                  )}
                </Box>
              </Link>
            ))}
          </Popover>
        </div>
        <ListAsCollateral
          onClose={onListDialogClose}
          open={dialogOpen}
          asset={asset}
          coffers={coffers || []}
        />
      </AssetListVariantBorrowItem>
    );
  }

  if (!realListing) {
    return <h3>Loading...</h3>;
  }

  return (
    <AssetListVariantLendItem>
      {preview ?? <div />}
      <Link {...linkProps} sx={{ overflow: "hidden" }}>
        <CollectionNameWrapper>
          <CollectionName>{asset.collection?.name ?? ""}</CollectionName>
          {asset.collection?.verified ? <VerifiedIcon /> : ""}
        </CollectionNameWrapper>
        <AssetName>{asset.name}</AssetName>
      </Link>
      <If condition={realTerm.amount === 0}>
        <Box
          className={`${style["asset-loan-info"]} w100`}
          sx={{
            alignItems: "top",
            flexFlow: {
              xs: "wrap",
            },
            gridColumn: "span 4",
          }}
        >
          <Box className="flex fj-c ai-c w100">
            <span style={{ color: themeType === "light" ? "black" : "white" }}>
              Requesting Offers
            </span>
          </Box>
        </Box>
      </If>
      <If condition={realTerm.amount > 0}>
        <>
          <Link {...linkProps}>
            <Box sx={{ display: "flex" }}>
              <Tooltip title={currency?.name || ""}>
                <img
                  className={style["loanIcon"]}
                  src={currency?.icon}
                  alt={currency?.name}
                  style={{
                    marginRight: "5px",
                    height: "22px",
                    width: "22px",
                    position: "relative",
                  }}
                />
              </Tooltip>
              <Tooltip title={formatCurrency(realTerm.amount * currency?.lastPrice, 2)}>
                <span
                  className={style["assetPrice"]}
                  style={{
                    color: `${themeType === "light" ? "black" : "white"}`,
                  }}
                >
                  {parseFloat(realTerm.amount.toFixed(5))}
                </span>
              </Tooltip>
            </Box>
          </Link>
          <Link {...linkProps}>
            <Tooltip title={formatCurrency(interestAmount * currency?.lastPrice, 2)}>
              <Box
                className={style["assetPriceStable"]}
                sx={{ display: "flex", alignItems: "center" }}
                style={{
                  color: `${themeType === "light" ? "black" : "white"}`,
                }}
              >
                <img
                  src={currency?.icon}
                  alt={currency?.name}
                  style={{
                    marginRight: "5px",
                    height: "22px",
                    width: "22px",
                    position: "relative",
                  }}
                />
                {interestAmount.toFixed(2)}
              </Box>
            </Tooltip>
          </Link>
          <Link {...linkProps}>{realTerm.apr}%</Link>
          <Link {...linkProps}>{prettifySeconds(realTerm.duration * 86400, "day")}</Link>
        </>
      </If>
      <div>
        <MoreIconButton
          theme-type={themeType}
          aria-haspopup="true"
          aria-expanded={flagMoreDropDown ? "true" : undefined}
          onClick={openMoreDropDown}
        >
          <MoreHorizOutlinedIcon />
        </MoreIconButton>
        <Popover
          id="moreDropDown"
          open={Boolean(flagMoreDropDown)}
          anchorEl={flagMoreDropDown}
          onClose={() => setFlagMoreDropDown(null)}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
          disableScrollLock={true}
        >
          {viewLinks.map((link, index) => (
            <Link
              key={`title-link-${link.title}`}
              href={link.url}
              style={{ textDecoration: "none", cursor: "pointer" }}
              target={`${link.isSelfTab ? "_self" : "_blank"}`}
              onClick={() => {
                if (link.alt === "Refresh") refreshMetaData();
                setFlagMoreDropDown(null);
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mb: `${index === viewLinks.length - 1 ? "0" : "15px"}`,
                }}
              >
                <Box sx={{ display: "flex" }}>
                  <img
                    src={link.startIcon}
                    style={{ width: "20px", marginRight: "10px" }}
                    alt={link.alt}
                  />
                  <Typography
                    variant="h6"
                    style={{
                      fontWeight: "normal",
                      fontSize: "1em",
                      textAlign: "center",
                      color: `${themeType === "light" ? "black" : "white"}`,
                    }}
                  >
                    {link.title}
                  </Typography>
                </Box>
                {link?.endIcon && (
                  <Box sx={{ ml: "7px", mt: "-2px" }}>
                    <img src={link.endIcon} style={{ width: "9px" }} alt={link.alt} />
                  </Box>
                )}
              </Box>
            </Link>
          ))}
        </Popover>
      </div>
    </AssetListVariantLendItem>
  );
};

export const AssetListVariant = (props: AssetListVariantProps): JSX.Element => {
  const defaultFn = useCallback(() => {
    console.log("checking for more data");
  }, []);

  const themeType = useSelector((state: RootState) => state.theme.mode);

  return (
    <Box className="flex fc w100">
      {props.type !== "borrow" && (
        <AssetListVariantLendGrid
          style={{
            color:
              themeType === "dark" ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)",
          }}
        >
          <div style={{ paddingLeft: "0.25rem" }}>Asset</div>
          <div></div>
          <div>Loan amount</div>
          <div>Interest</div>
          <div>APR</div>
          <div>Duration</div>
          <div>Actions</div>
        </AssetListVariantLendGrid>
      )}
      {props.type === "borrow" && (
        <AssetListVariantBorrowGrid
          style={{
            color:
              themeType === "dark" ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 0, 0, 0.5)",
          }}
        >
          <div style={{ paddingLeft: "0.25rem" }}>Asset</div>
          <div></div>
          <div style={{ textAlign: "center" }}>Liquidity</div>
          <div>Status</div>
          <div>Actions</div>
        </AssetListVariantBorrowGrid>
      )}
      <InfiniteScrollVariant
        dataLength={props.allAssetsCount} //This is important field to render the next data
        next={props.fetchData || defaultFn}
        hasMore={props.hasMore || false}
        loader={
          <Box className="flex fw fr fj-c ai-c w100">
            Loading
            <CircularProgress size={16} sx={{ ml: 1 }} />
          </Box>
        }
        className="w100"
        endMessage={<Box className="flex fw fr fj-c ai-c w100"></Box>}
        scrollableTarget={document.body}
      >
        {props.assets.map((asset: Asset, index: number) => (
          <AssetTemplate
            key={`asset-${index}`}
            asset={asset}
            listing={props.type === "loan" ? props.listings![index] : undefined}
            type={props.type}
          />
        ))}
      </InfiniteScrollVariant>
    </Box>
  );
};

export default AssetListVariant;
