/* eslint-disable @typescript-eslint/no-non-null-assertion */
import {
  Box,
  Button,
  Dialog,
  IconButton,
  Typography,
  Tooltip,
  Grid,
} from "@mui/material";
import { ArrowBackOutlined, CancelOutlined, InfoOutlined } from "@mui/icons-material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { formatCurrency } from "@fantohm/shared-helpers";
import { prettifySeconds } from "@fantohm/shared-web3";
import { TermsForm } from "../terms-form/terms-form";
import AcceptOfferForm from "../accept-offer-form/accept-offer-form";
import { Asset, COffer } from "../../types/backend-types";
import { getErc20CurrencyFromAddress } from "../../helpers/erc20Currency";
import Disclaimer from "./disclaimer";
import AcceptCOffer from "./accept-coffer";
import style from "./list-as-collateral.module.scss";
import ListType from "./list-type";
import { GetOffersConfirmation } from "./get-offers-confirmation";

export interface ListAsCollateralProps {
  open: boolean;
  asset: Asset;
  coffers?: COffer[];
  onClose: (value: boolean) => void;
}

export enum DialogState {
  DISCLAIMER,
  LIST_TYPE,
  TERMS,
  GET_OFFERS_CONFIRMATION,
}

export const ListAsCollateral = (props: ListAsCollateralProps): JSX.Element => {
  const navigate = useNavigate();
  const [dialogState, setDialogState] = useState<DialogState>(DialogState.DISCLAIMER);
  const [curCOffer, setAcceptOffer] = useState<COffer | undefined>(undefined);
  const { onClose, open } = props;

  const handleClose = () => {
    onClose(false);
    // resetting state displays content before the window rerenders.
    // Adding timeout so user doesn't see it.
    setTimeout(() => {
      setDialogState(DialogState.DISCLAIMER);
      setAcceptOffer(undefined);
    }, 300);
  };

  const COffersList = (): JSX.Element => {
    return (
      <>
        <Typography
          sx={{
            display: "flex",
            textAlign: "center",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          Available offers&nbsp;
          <Tooltip title="Liquidity available instantly. The loan commences with the displayed terms once the offer is accepted.">
            <InfoOutlined sx={{ color: "gray", marginTop: "3px" }} fontSize="small" />
          </Tooltip>
        </Typography>
        <Box sx={{ overflow: "auto" }}>
          <Box sx={{ height: "350px", padding: "10px" }}>
            {props.coffers!.map((coffer, index) => {
              const termCurrency = getErc20CurrencyFromAddress(
                coffer.term.currencyAddress
              );
              const interestRate = (coffer.term.duration / 36500) * coffer.term.apr;

              return (
                <Box
                  key={index}
                  sx={{
                    display: "flex",
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    py: "20px",
                    pl: "30px",
                    minHeight: "100px",
                    marginBottom: "10px",
                    borderRadius: "20px",
                    boxShadow: "0 0 10px #7e9aa92b",
                    cursor: "pointer",
                  }}
                  onClick={() => setAcceptOffer(coffer)}
                >
                  <Grid item container>
                    <Grid item md={3} xs={4}>
                      <Box>
                        <Typography>Offer value</Typography>
                        <Typography sx={{ display: "flex", alignItems: "center" }}>
                          <img
                            style={{
                              height: "20px",
                              width: "20px",
                              marginRight: "8px",
                            }}
                            src={termCurrency.icon}
                            alt={`${termCurrency.name} Token Icon`}
                          />
                          {coffer.term.amount.toFixed(6)}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid
                      item
                      xs={3}
                      sx={{ display: { sm: "none", xs: "block" }, my: "20px" }}
                    >
                      &nbsp;
                    </Grid>
                    <Grid item md={3} xs={4}>
                      <Box>
                        <Typography>Repayment</Typography>
                        <Typography sx={{ display: "flex", alignItems: "center" }}>
                          <img
                            style={{
                              height: "20px",
                              width: "20px",
                              marginRight: "8px",
                            }}
                            src={termCurrency.icon}
                            alt={`${termCurrency.name} Token Icon`}
                          />
                          {(coffer.term.amount * (1 + interestRate)).toFixed(4)}
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item md={3} xs={3}>
                      <Box>
                        <Typography>APR</Typography>
                        <Typography>
                          {formatCurrency(coffer.term.apr, 2).replace("$", "")}%
                        </Typography>
                      </Box>
                    </Grid>
                    <Grid item xs={4} sx={{ display: { sm: "none", xs: "block" } }}>
                      &nbsp;
                    </Grid>
                    <Grid item md={3} xs={4}>
                      <Box>
                        <Typography>Duration</Typography>
                        <Typography>
                          {prettifySeconds(coffer.term.duration * 86400)}
                        </Typography>
                      </Box>
                    </Grid>
                  </Grid>
                </Box>
              );
            })}
          </Box>
        </Box>
        <Button onClick={onViewAll} variant="contained" sx={{ my: "10px" }}>
          View all offers
        </Button>
        <Button onClick={onAcceptTerms} variant="contained">
          Set your own loan terms
        </Button>
      </>
    );
  };

  const onAcceptTerms = () => setDialogState(DialogState.LIST_TYPE);
  const onAcceptCOfferTerms = () => setDialogState(DialogState.TERMS);
  const onChooseSetTerms = () => setDialogState(DialogState.TERMS);
  const onChooseGetOffers = () => setDialogState(DialogState.GET_OFFERS_CONFIRMATION);

  const onViewAll = () =>
    navigate(`/asset/${props.asset?.assetContractAddress}/${props.asset?.tokenId}`);

  const onBack = () => {
    setAcceptOffer(undefined);
    setDialogState(DialogState.DISCLAIMER);
  };

  return (
    <Dialog
      onClose={handleClose}
      open={open}
      sx={{ padding: "1.5em" }}
      fullWidth
      className={style["dialogContainer"]}
    >
      {curCOffer && (
        <Box className="flex fr fj-fs" sx={{ position: "absolute", left: "16px" }}>
          <IconButton onClick={onBack}>
            <ArrowBackOutlined />
          </IconButton>
        </Box>
      )}
      <Box className="flex fr fj-c">
        <h1 style={{ margin: "0 0 0.5em 0" }}>
          {curCOffer
            ? "Accept offer"
            : !props.coffers || props.coffers.length === 0
            ? "Get liquidity"
            : dialogState === DialogState.DISCLAIMER
            ? "Instant liquidity"
            : "List as collateral"}
        </h1>
      </Box>
      <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
        <IconButton onClick={handleClose}>
          <CancelOutlined />
        </IconButton>
      </Box>
      <Box
        className={`flex fc ${style["body"]}`}
        sx={{ borderTop: "1px solid #aaaaaa", paddingTop: "1em" }}
      >
        {dialogState === DialogState.LIST_TYPE && (
          <ListType
            onChooseSetTerms={onChooseSetTerms}
            onChooseGetOffers={onChooseGetOffers}
          />
        )}
        {dialogState === DialogState.DISCLAIMER &&
          (!props.coffers || props.coffers.length === 0 ? (
            <Disclaimer onAcceptTerms={onAcceptTerms} />
          ) : curCOffer ? (
            <AcceptCOffer onAcceptTerms={onAcceptCOfferTerms} />
          ) : (
            <COffersList />
          ))}
        {dialogState === DialogState.GET_OFFERS_CONFIRMATION && (
          <GetOffersConfirmation onClose={onClose} asset={props.asset} />
        )}
        {dialogState === DialogState.TERMS &&
          (!curCOffer ? (
            <TermsForm
              key={`list-terms-${props.asset.tokenId}`}
              asset={props.asset}
              onClose={handleClose}
              type="borrow"
            />
          ) : (
            <AcceptOfferForm
              key={`list-terms-${props.asset.tokenId}`}
              asset={props.asset}
              onClose={handleClose}
              coffer={curCOffer}
            />
          ))}
      </Box>
    </Dialog>
  );
};

export default ListAsCollateral;
