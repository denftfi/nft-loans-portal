import {
  Box,
  Button,
  Container,
  Paper,
  SxProps,
  Theme,
  Tooltip,
  Typography,
} from "@mui/material";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useListingTermDetails } from "../../hooks/use-listing-terms";
import { AppDispatch, RootState } from "../../store";
import { selectListingFromAsset } from "../../store/selectors/listing-selectors";
import { Asset, Listing, TermsType } from "../../types/backend-types";
import { useGetListingsQuery } from "../../api/backend-api";
import UpdateTerms from "../update-terms/update-terms";
import style from "./borrower-listing-details.module.scss";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import { loadCurrencyFromAddress } from "../../store/reducers/currency-slice";
import CancelListing from "../cancel-listing/cancel-listing";
import { prettifySeconds } from "@fantohm/shared-web3";
import { ethValueToString, filterZeroDecimals } from "../../helpers/string-function";

export interface BorrowerListingDetailsProps {
  asset: Asset;
  sx?: SxProps<Theme>;
}

export interface EtherAmountTextProps {
  amount: number;
  decimals: number;
  title: any;
}

export const EtherAmountText = (props: EtherAmountTextProps): JSX.Element => {
  const amountString = ethValueToString(props.amount.toString());
  const [integerPart, decimalPart] = amountString.split(".");
  const matchString = decimalPart ? decimalPart.match(/0{5,}/g) : null;
  const splitDecimalPart = matchString ? decimalPart.split(matchString[0] || "") : [];

  return !splitDecimalPart.length ? (
    <Tooltip title={props.title}>
      <Typography component="span">
        {filterZeroDecimals(props.amount.toFixed(6))}
      </Typography>
    </Tooltip>
  ) : (
    <Tooltip title={props.title}>
      <Typography component="span">
        {integerPart}
        {decimalPart.length > 0 ? "." : ""}
        {splitDecimalPart[0]}0
        <Typography component="span" fontSize={12}>
          {matchString ? (matchString[0] || "").length : ""}
        </Typography>
        {filterZeroDecimals(splitDecimalPart[1].substring(0, 4))}
      </Typography>
    </Tooltip>
  );
};

export const BorrowerListingDetails = (
  props: BorrowerListingDetailsProps
): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { user, authSignature } = useSelector((state: RootState) => state.backend);
  const listing: Listing = useSelector((state: RootState) =>
    selectListingFromAsset(state, props.asset)
  );
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, listing?.term?.currencyAddress || "")
  );

  useEffect(() => {
    if (!listing?.term?.currencyAddress) return;
    dispatch(loadCurrencyFromAddress(listing.term.currencyAddress));
  }, [listing?.term?.currencyAddress]);

  useGetListingsQuery(
    {
      skip: 0,
      take: 50,
      contractAddresses: [props.asset.assetContractAddress],
      tokenIds: [props.asset.tokenId],
    },
    { skip: !authSignature || !user.address }
  );

  // calculate repayment totals
  const { repaymentTotal } = useListingTermDetails(listing);

  // update term
  const [dialogUpdateTermsOpen, setDialogUpdateTermsOpen] = useState(false);
  const onDialogUpdateTermsOpen = useCallback(() => {
    setDialogUpdateTermsOpen(true);
  }, []);

  const onDialogUpdateTermsClose = (accepted: boolean) => {
    setDialogUpdateTermsOpen(false);
  };

  // close listing
  const [dialogCancelListingOpen, setDialogCancelListingOpen] = useState(false);
  const onDialogCancelListingOpen = useCallback(() => {
    setDialogCancelListingOpen(true);
  }, []);

  const onDialogCancelListingClose = (accepted: boolean) => {
    setDialogCancelListingOpen(false);
  };

  return (
    <Container sx={props.sx}>
      <UpdateTerms
        onClose={onDialogUpdateTermsClose}
        open={dialogUpdateTermsOpen}
        listing={listing}
      />
      {listing && (
        <CancelListing
          onClose={onDialogCancelListingClose}
          open={dialogCancelListingOpen}
          listing={listing}
        />
      )}
      <Paper>
        <Box className="flex fr fj-sa fw">
          {!!listing?.term && listing.term.type === TermsType.STANDARD && (
            <>
              <Box className="flex fc">
                <Typography className={style["label"]}>Loan amount</Typography>
                <Typography
                  className={`${style["data"]}`}
                  sx={{ display: "flex", alignItems: "center" }}
                >
                  <img
                    src={currency.icon}
                    style={{ width: "20px", height: "20px", marginRight: "7px" }}
                    alt=""
                  />
                  <EtherAmountText
                    amount={listing.term.amount}
                    decimals={currency?.decimals || 18}
                    title={
                      !!currency &&
                      currency?.lastPrice &&
                      "~" &&
                      (listing.term.amount * currency?.lastPrice).toLocaleString(
                        "en-US",
                        {
                          style: "currency",
                          currency: "USD",
                        }
                      )
                    }
                  ></EtherAmountText>
                </Typography>
              </Box>
              <Box className="flex fc">
                <Typography className={style["label"]}>Repayment</Typography>
                <Typography
                  className={`${style["data"]} ${style["primary"]}`}
                  sx={{ display: "flex", alignItems: "center" }}
                >
                  <img
                    src={currency.icon}
                    style={{ width: "20px", height: "20px", marginRight: "7px" }}
                    alt=""
                  />
                  <EtherAmountText
                    amount={repaymentTotal}
                    decimals={currency?.decimals || 18}
                    title={
                      !!currency &&
                      currency?.lastPrice &&
                      "~" &&
                      (repaymentTotal * currency?.lastPrice).toLocaleString("en-US", {
                        style: "currency",
                        currency: "USD",
                      })
                    }
                  ></EtherAmountText>
                </Typography>
              </Box>
              <Box className="flex fc">
                <Typography className={style["label"]}>Duration</Typography>
                <Typography className={`${style["data"]}`}>
                  {prettifySeconds(listing?.term.duration * 86400, "day")}
                </Typography>
              </Box>
              <Box className="flex fc">
                <Typography className={style["label"]}>APR</Typography>
                <Typography className={`${style["data"]}`}>
                  {listing?.term.apr}%
                </Typography>
              </Box>
              <Box className="flex fc" sx={{ mt: { xs: "10px", md: "0" } }}>
                <Button
                  variant="contained"
                  onClick={onDialogUpdateTermsOpen}
                  style={{ backgroundColor: "#374fff" }}
                >
                  Update Terms
                </Button>
              </Box>
            </>
          )}
          <Box className="flex fc" sx={{ mt: { xs: "10px", md: "0" } }}>
            <Button variant="outlined" onClick={onDialogCancelListingOpen}>
              Cancel Listing
            </Button>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default BorrowerListingDetails;
