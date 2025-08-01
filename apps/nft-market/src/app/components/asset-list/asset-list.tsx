/* eslint-disable react/jsx-no-useless-fragment */
import { Box, CircularProgress, SxProps, Theme } from "@mui/material";
import { Asset, Listing } from "../../types/backend-types";
import LenderAsset from "./lender-asset/lender-asset";
import RentalAsset from "./rental-asset/rental-asset";
import BorrowerAsset from "./borrower-asset/borrower-asset";
import InfiniteScroll from "react-infinite-scroll-component";
import { useCallback } from "react";

export interface AssetListProps {
  allAssetsCount: number;
  assets: Asset[];
  listings?: Listing[];
  type: "lend" | "borrow" | "rent" | "loan";
  address?: string;
  sx?: SxProps<Theme>;
  fetchData?: () => any;
  hasMore?: boolean;
}

export enum LoansListFields {
  ASSET = "Asset",
  NAME = "Name",
  AMOUNT = "Loan amount",
  REPAYMENT = "Repayment",
  APR = "APR",
  DURATION = "Duration",
  ACTIONS = "Actions",
}

export const AssetList = (props: AssetListProps): JSX.Element => {
  const AssetThumb =
    props.type === "lend" || props.type === "loan"
      ? LenderAsset
      : props.type === "rent"
      ? RentalAsset
      : BorrowerAsset;
  const defaultFn = useCallback(() => {
    console.log("checking for more data");
  }, []);

  return (
    <Box className="flex w100">
      <InfiniteScroll
        dataLength={props.allAssetsCount} //This is important field to render the next data
        next={props.fetchData || defaultFn}
        hasMore={props.hasMore || false}
        loader={
          <Box className="flex fw fj-c ai-c w100">
            Loading
            <CircularProgress size={16} sx={{ ml: 1 }} />
          </Box>
        }
        className="flex fr fw w100"
        endMessage={<Box className="flex fw fr fj-c ai-c w100"></Box>}
        scrollableTarget={document.body}
      >
        {props.assets.map((asset: Asset, index: number) => (
          <AssetThumb
            key={`asset-${index}`}
            asset={asset}
            listing={props.type === "loan" ? props.listings![index] : undefined}
            forLoan={props.type === "loan"}
          />
        ))}
      </InfiniteScroll>
    </Box>
  );
};

export default AssetList;
