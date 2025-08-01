import React, { useMemo, useState } from "react";
import {
  Box,
  Chip,
  IconButton,
  Paper,
  Popover,
  Typography,
  Link,
  Tooltip,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { useSelector } from "react-redux";
import { MoreHorizOutlined, BoltOutlined } from "@mui/icons-material";
import { useMediaQuery } from "@material-ui/core";
import { isDev, useWeb3Context } from "@fantohm/shared-web3";
import PreviewImage from "../preview-image/preview-image";
import { Asset, AssetStatus } from "../../../types/backend-types";
import ListAsCollateral from "../../list-as-collateral/list-as-collateral";
import { RootState } from "../../../store";
import {
  useGetCOffersQuery,
  useGetNftAssetQuery,
  useGetCollectionsQuery,
} from "../../../api/backend-api";
import search from "../../../../assets/icons/search.svg";
import searchDark from "../../../../assets/icons/search-dark.svg";
import etherScan from "../../../../assets/icons/etherscan.svg";
import etherScanDark from "../../../../assets/icons/etherscan-dark.svg";
import refresh from "../../../../assets/icons/refresh.svg";
import refreshDark from "../../../../assets/icons/refresh-dark.svg";
import grayArrowRightUp from "../../../../assets/icons/gray-arrow-right-up.svg";
import openSea from "../../../../assets/icons/opensea-icon.svg";
import { getSymbolFromAddress } from "../../../helpers/erc20Currency";
import style from "./borrower-asset.module.scss";

export interface BorrowerAssetProps {
  asset: Asset;
  forLoan?: boolean;
}

export default function BorrowerAsset({ asset }: BorrowerAssetProps): JSX.Element {
  const [flagMoreDropDown, setFlagMoreDropDown] = useState<null | HTMLElement>(null);
  const [addressToRefresh, setAddressToRefresh] = useState<string>("");
  const [tokenIdToRefresh, setTokenIdToRefresh] = useState<string>("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const isTablet = useMediaQuery("(min-width:576px)");
  const { address } = useWeb3Context();
  const { data: metaDataResponse } = useGetNftAssetQuery(
    {
      contractAddress: addressToRefresh,
      tokenId: tokenIdToRefresh,
    },
    { skip: !addressToRefresh || !tokenIdToRefresh }
  );
  const { data: collections } = useGetCollectionsQuery({
    contractAddress: asset.assetContractAddress,
  });

  const bestOfferCollection = useMemo(
    () => (collections || []).find((x) => x.bestOffer > 0),
    [collections]
  );

  const chipColor = useMemo(() => {
    if (!asset) return;
    switch (asset.status) {
      case AssetStatus.New:
      case AssetStatus.Ready:
        return "grey";
      case AssetStatus.Listed:
      case AssetStatus.Rentable:
        return "blue";
      case AssetStatus.Locked:
      case AssetStatus.InRent:
        return "dark";
      default:
        return;
    }
  }, [asset]);

  const openMoreDropDown = (event: React.MouseEvent<HTMLButtonElement>) => {
    setFlagMoreDropDown(event.currentTarget);
  };

  const refreshMetaData = () => {
    setAddressToRefresh(asset.assetContractAddress);
    setTokenIdToRefresh(asset.tokenId);
  };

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

  const { data: coffers } = useGetCOffersQuery({
    contractAddresses: asset.assetContractAddress,
    isActive: true,
    sortQuery: "coffer.updatedAt:DESC",
  });

  const activeCOffers = useMemo(() => {
    return (coffers || [])
      .filter(
        (x) =>
          x.collection.toLowerCase() === asset?.assetContractAddress.toLowerCase() &&
          x.lender.address.toLowerCase() !== asset.owner.address.toLowerCase() &&
          x.lender.address.toLowerCase() !== address.toLowerCase()
      )
      .slice(0, 10);
  }, [coffers, asset]);

  const onListDialogClose = () => setDialogOpen(false);

  const handleCOffer = () => setDialogOpen(true);

  const collectionName = useMemo(() => {
    const cName = (collections || []).length > 0 ? collections![0].name : "";
    return (asset.collection && asset.collection.name) || cName;
  }, [asset, collections]);

  return (
    <Tooltip arrow PopperProps={{ sx: { marginTop: "-150px !important" } }} title="">
      <Paper
        style={{
          borderRadius: isTablet ? "28px" : "14px",
          display: "flex",
          flexDirection: "column",
          padding: "0",
          position: "relative",
          opacity:
            asset.status === AssetStatus.Listed ||
            asset.status === AssetStatus.Locked ||
            asset.collection?.verified ||
            (collections || []).filter((x) => x.verified).length > 0
              ? 1
              : 0.4,
        }}
        className={style["assetBox"]}
      >
        <Box
          sx={{
            display: "flex",
            justifyContent: isTablet ? "space-between" : "center",
            position: "absolute",
            width: "100%",
            zIndex: 10,
            mt: isTablet ? "20px" : "0px",
            paddingLeft: isTablet ? "10px" : 0,
            paddingRight: isTablet ? "10px" : 0,
          }}
        >
          <Chip label={statusText || "Unlisted"} className={`nft-status ${chipColor}`} />
          <IconButton
            sx={{
              position: isTablet ? "relative" : "absolute",
              zIndex: 10,
              right: isTablet ? "0" : "-4px",
              top: isTablet ? "0" : "-8px",
            }}
            className={style["moreButton"]}
            aria-haspopup="true"
            aria-expanded={flagMoreDropDown ? "true" : undefined}
            onClick={openMoreDropDown}
          >
            <MoreHorizOutlined />
          </IconButton>
          <Popover
            id="moreDropDown"
            open={Boolean(flagMoreDropDown)}
            anchorEl={flagMoreDropDown}
            onClose={() => setFlagMoreDropDown(null)}
            anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
            disableScrollLock={true}
          >
            {viewLinks.map((link, index) => (
              <Link
                key={link.title}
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
        </Box>
        {asset.tokenId && (
          <RouterLink
            to={`/asset/${asset.assetContractAddress}/${asset.tokenId}`}
            className={style["assetImage"]}
            style={{ borderRadius: isTablet ? "28px" : "14px" }}
          >
            <div style={{ borderRadius: isTablet ? "28px" : "14px" }}>
              <PreviewImage asset={asset} metaDataResponse={metaDataResponse} />
            </div>
            <Box className="flex fc fj-c ai-c">
              {collectionName.length > 0 && (
                <Box
                  sx={{
                    display: "flex",
                    justifyContent: "center",
                    position: "absolute",
                    textAlign: "center",
                    width: "100%",
                    top: 0,
                  }}
                >
                  <span className={style["collectionName"]}>{collectionName}</span>
                </Box>
              )}
              <span
                style={{
                  fontWeight: "700",
                  fontSize: isTablet ? "20px" : "14px",
                  margin: "2em 0",
                  textAlign: "center",
                  paddingLeft: "5%",
                  paddingRight: "5%",
                  color: `${themeType === "light" ? "black" : "white"}`,
                  overflowWrap: "break-word",
                  width: "100%",
                }}
              >
                {asset.name || "#" + asset.tokenId}
              </span>
            </Box>
          </RouterLink>
        )}
        {bestOfferCollection && asset.status !== AssetStatus.Locked && (
          <Box
            sx={{
              position: "absolute",
              display: "flex",
              left: "20%",
              right: "20%",
              bottom: "35%",
              alignItems: "center",
              justifyContent: "center",
              height: "40px",
              borderRadius: "20px",
              background: "#006a4e",
              cursor: "pointer",
            }}
            onClick={handleCOffer}
          >
            <BoltOutlined sx={{ color: "gold" }} fontSize="small" />
            <Typography fontSize={14} color="white" fontWeight={700}>
              {bestOfferCollection.bestOffer}{" "}
              {getSymbolFromAddress(bestOfferCollection.bestOfferCurrency)} available
            </Typography>
          </Box>
        )}
        <ListAsCollateral
          onClose={onListDialogClose}
          open={dialogOpen}
          asset={asset}
          coffers={activeCOffers}
        />
      </Paper>
    </Tooltip>
  );
}
