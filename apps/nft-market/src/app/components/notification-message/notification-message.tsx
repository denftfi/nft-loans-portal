import { Avatar, Badge, Box } from "@mui/material";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { utils } from "ethers";
import {
  queryAssetsFromBackend,
  useGetListingQuery,
  useGetTermQuery,
  useGetLoanQuery,
  useGetOfferQuery,
  useGetRentalQuery,
  useGetRentalRequestQuery,
  useUpdateUserNotificationMutation,
  useGetCollectionsQuery,
  useGetCOfferQuery,
  useCreateCollectionNotificationMutation,
  useUpdateCollectionNotificationMutation,
} from "../../api/backend-api";
import {
  Asset,
  Notification,
  NotificationContext,
  NotificationStatus,
  Terms,
  User,
  UserType,
  Rental,
  RentalRequest,
  Loan,
  Collection,
  COffer,
} from "../../types/backend-types";
import { RootState } from "../../store";
import { prettifySeconds } from "@fantohm/shared-web3";
import { addressEllipsis, formatCurrency } from "@fantohm/shared-helpers";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import avatarPlaceholder from "../../../assets/images/profile-placeholder.png";
import { useTermDetails } from "../../hooks/use-term-details";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import style from "./notification-message.module.scss";

export interface NotificationMessageProps {
  notification: Notification;
  short?: boolean;
  isMenu?: boolean;
}

export type MessageProp = {
  collection?: Collection;
  rental?: Rental;
  rentalRequest?: RentalRequest;
  coffer?: COffer;
  loan?: Loan;
  notification: Notification;
  asset?: Asset;
  short: boolean;
  terms?: Terms;
  term?: Terms;
  borrower?: User;
  lender?: User;
};

const getBlueText = (text: any) => {
  return <span style={{ color: "#374fff" }}>{text}</span>;
};

const NewLoanLender = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);

  const shortMsg = <span>You have funded a new loan on {getBlueText(asset?.name)}.</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have funded a new loan on {getBlueText(asset?.name)} for{" "}
      {formatCurrency(terms?.amount || 0, 2)} {currency.symbol} over {terms?.duration}{" "}
      days, with a total repayment of {formatCurrency(interestAmount || 0, 2)}{" "}
      {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const NewLoanBorrower = ({ asset, short, terms, lender }: MessageProp): JSX.Element => {
  const { repaymentTotal, currency } = useTermDetails(terms);
  const shortMsg = (
    <span>
      {addressEllipsis(lender?.address || "")} has funded your loan on{" "}
      {getBlueText(asset?.name)}
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {addressEllipsis(lender?.address || "")} has funded your loan on{" "}
      {getBlueText(asset?.name)}, and {formatCurrency(terms?.amount || 0, 2)}{" "}
      {currency.symbol} has been released to your wallet. You will need to repay{" "}
      {formatCurrency(repaymentTotal || 0, 2)} {currency.symbol} to{" "}
      {addressEllipsis(lender?.address || "")} to retrieve your NFT.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const LiquidationLender = ({ asset, short }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>You have liquidated the loan on {getBlueText(asset?.name)}.</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You liquidated the loan on {getBlueText(asset?.name)} and the NFT has been
      transferred to your wallet.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const LiquidationBorrower = ({ asset, short }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>The loan on {getBlueText(asset?.name)} has been liquidated.</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The loan on {getBlueText(asset?.name)} has expired without repayment and the lender
      has claimed the NFT.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RepaymentLender = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { repaymentTotal, currency } = useTermDetails(terms);
  const shortMsg = (
    <span>
      {addressEllipsis(asset?.owner.address || "")} has successfully repaid their loan on{" "}
      {getBlueText(asset?.name)}
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {addressEllipsis(asset?.owner.address || "")} has repaid their loan on{" "}
      {getBlueText(asset?.name)}. {formatCurrency(repaymentTotal || 0, 2)}{" "}
      {currency.symbol} has been transferred to your wallet.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RepaymentBorrower = ({ asset, short }: MessageProp): JSX.Element => {
  //  const { repaymentTotal } = useTermDetails(terms);
  const shortMsg = <span>You have repaid your loan on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your loan has been repaid and {getBlueText(asset?.name)} has been transferred back
      to your wallet.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const NewOfferLender = ({ asset, short, terms, term }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(term || terms);
  const shortMsg = <span>You sent an offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have sent an offer on {getBlueText(asset?.name)} for{" "}
      {formatCurrency((term || terms)?.amount || 0, 2)} {currency.symbol} over{" "}
      {(term || terms)?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const NewOfferBorrower = ({ asset, short, terms, term }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(term || terms);
  const shortMsg = <span>You have a new offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have received an offer on {getBlueText(asset?.name)} for{" "}
      {formatCurrency((term || terms)?.amount || 0, 2)} {currency.symbol} over{" "}
      {(term || terms)?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferAcceptedLender = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);
  const shortMsg = (
    <span>
      {addressEllipsis(asset?.owner.address || "")} has accepted your offer on{" "}
      {getBlueText(asset?.name)}
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {addressEllipsis(asset?.owner.address || "")} has accepted your offer on{" "}
      {getBlueText(asset?.name)} for {formatCurrency(terms?.amount || 0, 2)}{" "}
      {currency.symbol} over {terms?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferAcceptedBorrower = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);
  const shortMsg = <span>You have accepted an offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have accepted an offer on {getBlueText(asset?.name)}
      for {formatCurrency(terms?.amount || 0, 2)} {currency.symbol} over {terms?.duration}{" "}
      days, with a repayment of {formatCurrency(interestAmount || 0, 2)} {currency.symbol}
      .
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferUpdatedLender = ({ asset, short, terms, term }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(term || terms);
  const shortMsg = <span>Your offer has been updated on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your offer has been updated on {getBlueText(asset?.name)} for{" "}
      {formatCurrency((term || terms)?.amount || 0, 2)} {currency.symbol} over{" "}
      {(term || terms)?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferUpdatedBorrower = ({
  asset,
  short,
  terms,
  term,
}: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(term || terms);
  const shortMsg = <span>The offer on {getBlueText(asset?.name)} has been updated</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The offer on {getBlueText(asset?.name)} has been updated for{" "}
      {formatCurrency((term || terms)?.amount || 0, 2)} {currency.symbol} over{" "}
      {(term || terms)?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferRejectedLender = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);
  const shortMsg = (
    <span>Your offer has been rejected on {getBlueText(asset?.name)}</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your offer for {formatCurrency(terms?.amount || 0, 2)} {currency.symbol} over{" "}
      {terms?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol} has been removed on{" "}
      {getBlueText(asset?.name)}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferCancelledBorrower = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);
  const shortMsg = (
    <span>The offer on {getBlueText(asset?.name)} has been cancelled</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The offer on {getBlueText(asset?.name)} has been cancelled for{" "}
      {formatCurrency(terms?.amount || 0, 2)} {currency.symbol} over {terms?.duration}{" "}
      days, with a total repayment of {formatCurrency(interestAmount || 0, 2)}{" "}
      {currency.symbol}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferRemovedLender = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);
  const shortMsg = <span>Your offer has been removed on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your offer for {formatCurrency(terms?.amount || 0, 2)} {currency.symbol} over{" "}
      {terms?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol} has been removed on{" "}
      {getBlueText(asset?.name)}.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const OfferRemovedBorrower = ({ asset, short, terms }: MessageProp): JSX.Element => {
  const { interestAmount, currency } = useTermDetails(terms);
  const shortMsg = <span>The offer on {getBlueText(asset?.name)} has been removed</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The offer on {getBlueText(asset?.name)} for {formatCurrency(terms?.amount || 0, 2)}{" "}
      {currency.symbol} over {terms?.duration} days, with a total repayment of{" "}
      {formatCurrency(interestAmount || 0, 2)} {currency.symbol} has been removed.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const ListingCancelledLender = ({ asset, short }: MessageProp): JSX.Element => {
  // const { interestAmount, currencyPrice } = useTermDetails(terms);
  const shortMsg = <span>The listing for {getBlueText(asset?.name)} was cancelled</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The listing on {getBlueText(asset?.name)} was cancelled. Your offer is no longer
      active.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const ListingCancelledBorrower = ({ asset, short }: MessageProp): JSX.Element => {
  //const { interestAmount, currencyPrice } = useTermDetails(terms);
  const shortMsg = (
    <span>The listing on {getBlueText(asset?.name)} has been cancelled</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The listing on {getBlueText(asset?.name)} has been cancelled.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const NewRentalLender = ({ asset, short, rental }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>{getBlueText(asset?.name)} is transferred to a rental wallet for utility.</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {getBlueText(asset?.name)} is transferred to a rental wallet for utility and will be
      released back to you after {new Date(rental?.expireAt || 0).toString()}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const NewRentalBorrower = ({ asset, short, rental }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>
      Your offer on {getBlueText(asset?.name)} has been accepted and is transferred to a
      rental wallet for utility.
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your offer on {getBlueText(asset?.name)} has been accepted and is transferred to a
      rental wallet for utility and will be released back to you after{" "}
      {new Date(rental?.expireAt || 0).toString()}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalExpiredLender = ({ asset, short, rental }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>
      Your rental on {getBlueText(asset?.name)} is expired and {getBlueText(asset?.name)}{" "}
      is ready to be claimed back
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your rental on {getBlueText(asset?.name)} is expired and {getBlueText(asset?.name)}{" "}
      is ready to be claimed back
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalExpiredBorrower = ({ asset, short, rental }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>
      Your rental on {getBlueText(asset?.name)} has expired and {getBlueText(asset?.name)}{" "}
      is being returned to its owner.
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your rental on {getBlueText(asset?.name)} has expired and {getBlueText(asset?.name)}{" "}
      is being returned to its owner.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalClaimedLender = ({ asset, short, rental }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>You successfully claimed {getBlueText(asset?.name)} back from rental.</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You successfully claimed {getBlueText(asset?.name)} back from rental.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalClaimedBorrower = ({ asset, short, rental }: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>Your rental on {getBlueText(asset?.name)} is claimed back.</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your rental on {getBlueText(asset?.name)} is claimed back.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const oneMin = 60;
const oneHour = 60 * oneMin;
const oneDay = 24 * oneHour;
const oneWeek = oneDay * 7;
const oneMonth = oneDay * 30;
const getDuration = (duration: number) => {
  if (duration % oneMonth === 0) {
    return `${duration / oneMonth} months`;
  }
  if (duration % oneWeek === 0) {
    return `${duration / oneWeek} weeks`;
  }
  return `${duration / oneDay} days`;
};

const NewRentalOfferLender = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = <span>You have a new rental offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have an offer on {getBlueText(asset?.name)} from{" "}
      {getBlueText(addressEllipsis(rentalRequest?.borrower.address || ""))} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const UpdateRentalTermsBorrower = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = (
    <span>The rental terms on {getBlueText(asset?.name)} have been updated by owner</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The rental terms on {getBlueText(asset?.name)} have been updated by owner to{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const CancelRentalTermsBorrower = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const shortMsg = (
    <span>The rental terms on {getBlueText(asset?.name)} has been cancelled</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      The rental terms on {getBlueText(asset?.name)} has been cancelled.
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const NewRentalOfferBorrower = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = (
    <span>You have created a new rental offer on {getBlueText(asset?.name)}</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have created a new rental offer on {getBlueText(asset?.name)} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const UpdateRentalOfferLender = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = (
    <span>
      {getBlueText(addressEllipsis(rentalRequest?.borrower.address || ""))} has updated
      his rental offer on {getBlueText(asset?.name)}
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {getBlueText(addressEllipsis(rentalRequest?.borrower.address || ""))} has updated
      his rental offer on {getBlueText(asset?.name)} to{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const UpdateRentalOfferBorrower = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = (
    <span>You have updated your rental offer on {getBlueText(asset?.name)}</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have updated your rental offer on {getBlueText(asset?.name)} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalOfferRejectedLender = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = <span>You have rejected an offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have rejected an offer on {getBlueText(asset?.name)} from{" "}
      {getBlueText(addressEllipsis(rentalRequest?.borrower.address || ""))} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalOfferRejectedBorrower = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = (
    <span>Your offer on {getBlueText(asset?.name)} has been rejected</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your offer on {getBlueText(asset?.name)} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)} has been
      rejected
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalOfferCancelledLender = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = <span>An offer on {getBlueText(asset?.name)} has been cancelled</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      An offer on {getBlueText(asset?.name)} from{" "}
      {getBlueText(addressEllipsis(rentalRequest?.borrower.address || ""))} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)} has been
      cancelled
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalOfferCancelledBorrower = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = <span>You have cancelled an offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have cancelled an offer on {getBlueText(asset?.name)} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const RentalOfferAccepted = ({
  asset,
  short,
  rentalRequest,
}: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, rentalRequest?.payCurrency || "")
  );
  const shortMsg = <span>You have accepted an offer on {getBlueText(asset?.name)}</span>;
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      You have accepted an offer on {getBlueText(asset?.name)} from{" "}
      {getBlueText(addressEllipsis(rentalRequest?.borrower.address || ""))} for{" "}
      {utils.formatUnits(
        Number(rentalRequest?.payAmount || "0").toLocaleString("fullwide", {
          useGrouping: false,
        }),
        currency.decimals
      )}{" "}
      {currency.symbol} over {getDuration(rentalRequest?.rentalDuration || 0)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const COfferAccepted = ({ collection, short, loan }: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, loan?.term?.currencyAddress || "")
  );
  const shortMsg = (
    <span>
      Your collection offer on {getBlueText(collection?.name)} has been accepted
    </span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      Your collection offer on {getBlueText(collection?.name)} for{" "}
      {loan?.term?.amount || 0} {currency.symbol} over{" "}
      {getDuration((loan?.term?.duration || 0) * 86400)} has been accepted
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const COfferUpdated = ({ collection, short, coffer, term }: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, (term || coffer?.term)?.currencyAddress || "")
  );
  const shortMsg = (
    <span>A collection offer on {getBlueText(collection?.name)} has been updated</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {getBlueText(addressEllipsis(coffer?.lender.address || ""))} updated the collection
      offer on {getBlueText(collection?.name)} as{" "}
      {((term || coffer?.term)?.amount || 0).toString()} {currency.symbol} over{" "}
      {getDuration(((term || coffer?.term)?.duration || 0) * 86400)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

const COfferRemoved = ({ collection, short, coffer }: MessageProp): JSX.Element => {
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, coffer?.term?.currencyAddress || "")
  );
  const shortMsg = (
    <span>A collection offer on {getBlueText(collection?.name)} has been cancelled</span>
  );
  const longMsg = (
    <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
      {getBlueText(addressEllipsis(coffer?.lender.address || ""))} cancelled the
      collection offer on {getBlueText(collection?.name)} which has{" "}
      {(coffer?.term.amount || 0).toString()} {currency.symbol} over{" "}
      {getDuration((coffer?.term.duration || 0) * 86400)}
    </span>
  );
  return (
    <Box className="flex fc">
      {shortMsg}
      {!short && longMsg}
    </Box>
  );
};

export const NotificationMessage = ({
  notification,
  short,
  isMenu,
}: NotificationMessageProps): JSX.Element => {
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const [assetListingId, setAssetListingId] = useState<string>();
  const [loanId, setLoanId] = useState<string>();
  const [termId, setTermId] = useState<string | null>(null);
  const [rentalId, setRentalId] = useState<string>();
  const [rentalRequestId, setRentalRequestId] = useState<string>();
  const [cofferId, setCOfferId] = useState<string>();
  const [offerId, setOfferId] = useState<string>();
  const [asset, setAsset] = useState<Asset>();
  const [terms, setTerms] = useState<Terms>();
  const [contextType, setContextType] = useState<
    "loan" | "listing" | "offer" | "rental" | "rentalRequest" | "coffer"
  >();
  const [lender, setLender] = useState<User>();
  const [borrower, setBorrower] = useState<User>();
  const navigate = useNavigate();
  const [updateNotification] = useUpdateUserNotificationMutation();
  const [createCollectionNotification] = useCreateCollectionNotificationMutation();
  const [updateCollectionNotification] = useUpdateCollectionNotificationMutation();
  const [createdAgo, setCreatedAgo] = useState(
    prettifySeconds((Date.now() - notification.notifyTime) / 1000)
  );

  const { data: listing } = useGetListingQuery(assetListingId, {
    skip: !assetListingId,
  });
  const { data: loan } = useGetLoanQuery(loanId, {
    skip: !loanId,
  });
  const { data: term } = useGetTermQuery(termId || "123", {
    skip: !termId,
  });
  const { data: offer } = useGetOfferQuery(offerId, {
    skip: !offerId,
  });
  const { data: rental } = useGetRentalQuery(rentalId, {
    skip: !rentalId,
  });
  const { data: rentalRequestData } = useGetRentalRequestQuery(rentalRequestId, {
    skip: !rentalRequestId,
  });
  const { data: coffer } = useGetCOfferQuery(cofferId, {
    skip: !cofferId,
  });
  const { data: collections } = useGetCollectionsQuery(
    {
      contractAddress:
        loan?.coffer?.collection || coffer?.collection || notification.coffer?.collection,
    },
    {
      skip: !(
        loan?.coffer?.collection ||
        coffer?.collection ||
        notification.coffer?.collection
      ),
    }
  );
  const collection = useMemo(
    () => ((collections || []).length > 0 ? collections![0] : undefined),
    [collections]
  );

  const [rentalRequest, setRentalRequest] = useState<RentalRequest>();
  useEffect(() => {
    if (rentalRequestData) {
      queryAssetsFromBackend([
        {
          contractAddress: rentalRequestData.collection,
          tokenId: rentalRequestData.tokenId,
        },
      ]).then((assets) => {
        if (assets) {
          setRentalRequest({
            ...rentalRequestData,
            asset: assets.find(
              (asset) =>
                asset.assetContractAddress?.toLowerCase() ===
                  rentalRequestData.collection?.toLowerCase() &&
                asset.tokenId?.toLowerCase() === rentalRequestData.tokenId?.toLowerCase()
            ),
          });
        }
      });
    }
  }, [rentalRequestData]);

  // set the ID for the correct object to trigger get query
  useEffect(() => {
    switch (notification.context) {
      case NotificationContext.NewLoan:
      case NotificationContext.COfferAccepted:
      case NotificationContext.Liquidation:
      case NotificationContext.Repayment:
        setLoanId(notification.contextId);
        setContextType("loan");
        break;
      case NotificationContext.ListingCancelled:
        setAssetListingId(notification.contextId);
        setContextType("listing");
        break;
      case NotificationContext.NewOffer:
      case NotificationContext.OfferAccepted:
      case NotificationContext.OfferUpdated:
      case NotificationContext.OfferRemoved:
      case NotificationContext.OfferRejected:
      case NotificationContext.OfferCancelled:
        setOfferId(notification.contextId);
        setTermId(notification.subContextId);
        setContextType("offer");
        break;
      case NotificationContext.NewRental:
      case NotificationContext.RentalExpired:
      case NotificationContext.RentalClaimed:
        setRentalId(notification.contextId);
        setContextType("rental");
        break;
      case NotificationContext.UpdateRentalTerms:
      case NotificationContext.CancelRentalTerms:
      case NotificationContext.NewRentalOffer:
      case NotificationContext.UpdateRentalOffer:
      case NotificationContext.RentalOfferAccepted:
      case NotificationContext.RentalOfferRejected:
      case NotificationContext.RentalOfferCancelled:
        setRentalRequestId(notification.contextId);
        setContextType("rentalRequest");
        break;
      case NotificationContext.COfferUpdated:
      case NotificationContext.COfferRemoved:
        setCOfferId(notification.contextId);
        setTermId(notification.subContextId);
        setContextType("coffer");
        break;
    }
  }, [notification.context]);

  // loan is loaded
  useMemo(() => {
    switch (contextType) {
      case "loan":
        setAsset(loan?.assetListing.asset);
        setTerms(loan?.term);
        setLender(loan?.lender);
        setBorrower(loan?.borrower);
        return loan && loan.assetListing.asset.imageUrl
          ? loan.assetListing.asset.imageUrl
          : avatarPlaceholder;
      case "listing":
        setAsset(listing?.asset);
        setTerms(listing?.term);
        setLender({} as User);
        setBorrower(listing?.asset.owner);
        return listing && listing.asset.imageUrl
          ? listing.asset.imageUrl
          : avatarPlaceholder;
      case "offer":
        setAsset(offer?.assetListing?.asset);
        setTerms(offer?.term);
        setLender(offer?.lender);
        setBorrower(offer?.assetListing?.asset.owner);
        return offer && offer.assetListing?.asset.imageUrl
          ? offer.assetListing?.asset.imageUrl
          : avatarPlaceholder;
      case "rental":
        setAsset(rental?.request.asset);
        setLender(rental?.lender);
        setLender(rental?.borrower);
        return rental && rental.request.asset && rental.request.asset.imageUrl
          ? rental.request.asset.imageUrl
          : avatarPlaceholder;
      case "rentalRequest":
        setAsset(rentalRequest?.asset);
        setLender(rentalRequest?.lender);
        setLender(rentalRequest?.borrower);
        return rentalRequest && rentalRequest.asset && rentalRequest.asset.imageUrl
          ? rentalRequest.asset.imageUrl
          : avatarPlaceholder;
      case "coffer":
        setLender(coffer?.lender);
        return avatarPlaceholder;
      default:
        return avatarPlaceholder;
    }
  }, [contextType, loan, offer, listing, rental, rentalRequest, coffer]);

  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, notification.coffer?.term?.currencyAddress || "")
  );
  const { user } = useSelector((state: RootState) => state.backend);

  const message = useMemo(() => {
    // eslint-disable-next-line react/jsx-no-useless-fragment
    if (!notification.context) {
      return (
        <Box className="flex fc">
          <span>
            You received a new collection offer on {getBlueText(collection?.name)}
          </span>
          {!short && (
            <span style={{ marginTop: "10px", fontSize: "0.85rem" }}>
              You have a collection offer on {getBlueText(collection?.name)} from{" "}
              {getBlueText(addressEllipsis(notification.coffer?.lender?.address || ""))}{" "}
              for {(notification.coffer?.term?.amount || 0).toString()} {currency.symbol}{" "}
              over {getDuration((notification.coffer?.term?.duration || 0) * 86400)}
            </span>
          )}
        </Box>
      );
    }
    if (!asset && !coffer) return <></>;
    const msgParams = {
      collection,
      rental,
      rentalRequest,
      coffer,
      notification,
      short: !!short,
      asset,
      terms,
      term,
      borrower,
      lender,
      loan,
    };
    let MsgType;
    switch (notification.context) {
      case NotificationContext.NewLoan:
        MsgType =
          notification.userType === UserType.Lender ? NewLoanLender : NewLoanBorrower;
        break;
      case NotificationContext.Liquidation:
        MsgType =
          notification.userType === UserType.Lender
            ? LiquidationLender
            : LiquidationBorrower;
        break;
      case NotificationContext.Repayment:
        MsgType =
          notification.userType === UserType.Lender ? RepaymentLender : RepaymentBorrower;
        break;
      case NotificationContext.ListingCancelled:
        MsgType =
          notification.userType === UserType.Lender
            ? ListingCancelledLender
            : ListingCancelledBorrower;
        break;
      case NotificationContext.NewOffer:
        MsgType =
          notification.userType === UserType.Lender ? NewOfferLender : NewOfferBorrower;
        break;
      case NotificationContext.OfferAccepted:
        MsgType =
          notification.userType === UserType.Lender
            ? OfferAcceptedLender
            : OfferAcceptedBorrower;
        break;
      case NotificationContext.OfferUpdated:
        MsgType =
          notification.userType === UserType.Lender
            ? OfferUpdatedLender
            : OfferUpdatedBorrower;
        break;
      case NotificationContext.OfferRemoved:
        MsgType =
          notification.userType === UserType.Lender
            ? OfferRemovedLender
            : OfferRemovedBorrower;
        break;
      case NotificationContext.OfferRejected:
        MsgType = notification.userType === UserType.Lender ? OfferRejectedLender : null;
        break;
      case NotificationContext.NewRental:
        MsgType =
          notification.userType === UserType.Lender ? NewRentalLender : NewRentalBorrower;
        break;
      case NotificationContext.RentalExpired:
        MsgType =
          notification.userType === UserType.Lender
            ? RentalExpiredLender
            : RentalExpiredBorrower;
        break;
      case NotificationContext.RentalClaimed:
        MsgType =
          notification.userType === UserType.Lender
            ? RentalClaimedLender
            : RentalClaimedBorrower;
        break;
      case NotificationContext.UpdateRentalTerms:
        MsgType =
          notification.userType === UserType.Lender ? null : UpdateRentalTermsBorrower;
        break;
      case NotificationContext.CancelRentalTerms:
        MsgType =
          notification.userType === UserType.Lender ? null : CancelRentalTermsBorrower;
        break;
      case NotificationContext.NewRentalOffer:
        MsgType =
          notification.userType === UserType.Lender
            ? NewRentalOfferLender
            : NewRentalOfferBorrower;
        break;
      case NotificationContext.UpdateRentalOffer:
        MsgType =
          notification.userType === UserType.Lender
            ? UpdateRentalOfferLender
            : UpdateRentalOfferBorrower;
        break;
      case NotificationContext.RentalOfferRejected:
        MsgType =
          notification.userType === UserType.Lender
            ? RentalOfferRejectedLender
            : RentalOfferRejectedBorrower;
        break;
      case NotificationContext.RentalOfferCancelled:
        MsgType =
          notification.userType === UserType.Lender
            ? RentalOfferCancelledLender
            : RentalOfferCancelledBorrower;
        break;
      case NotificationContext.RentalOfferAccepted:
        MsgType = RentalOfferAccepted;
        break;
      case NotificationContext.COfferAccepted:
        MsgType = COfferAccepted;
        break;
      case NotificationContext.COfferUpdated:
        MsgType = COfferUpdated;
        break;
      case NotificationContext.COfferRemoved:
        MsgType = COfferRemoved;
        break;
      case NotificationContext.OfferCancelled:
        MsgType =
          notification.userType === UserType.Borrower ? OfferCancelledBorrower : null;
        break;
    }
    if (MsgType) {
      return <MsgType {...msgParams} />;
    } else {
      return null;
    }
  }, [
    notification.context,
    asset,
    borrower,
    lender,
    terms,
    short,
    rental,
    rentalRequest,
    loan,
    coffer,
    collection,
  ]);

  const handleRecordClick = useCallback(() => {
    if (notification.coffer) {
      if (notification.id) {
        updateCollectionNotification({
          id: notification.id,
          status: notification?.status !== NotificationStatus.Read,
        });
      } else {
        createCollectionNotification({
          user,
          coffer: notification.coffer,
          subContextId: notification.coffer.term.id,
        });
      }
    } else {
      updateNotification({
        ...notification,
        status:
          notification.status === NotificationStatus.Read
            ? NotificationStatus.Unread
            : NotificationStatus.Read,
      });
    }
    navigate(
      notification.coffer
        ? `/borrow?collection=${notification.coffer.collection}`
        : contextType === "coffer"
        ? `/borrow?collection=${coffer?.collection}`
        : notification.context === NotificationContext.COfferAccepted &&
          notification.userType !== UserType.Lender
        ? `/borrow?collection=${coffer?.collection}`
        : `/asset/${asset?.assetContractAddress}/${asset?.tokenId}`
    );
  }, [notification, asset]);

  useEffect(() => {
    if (!notification) return;
    const calcCreatedAgo = () => {
      let createdAtTimestamp = notification.notifyTime;
      if (
        notification.context === NotificationContext.NewRentalOffer &&
        rentalRequest?.createdAt
      ) {
        createdAtTimestamp = Date.parse(rentalRequest.createdAt);
      }
      if (notification.context === NotificationContext.NewRental && rental?.createdAt) {
        createdAtTimestamp = Date.parse(rental.createdAt);
      }
      if (contextType === "coffer" && coffer?.updatedAt) {
        createdAtTimestamp = Date.parse(coffer.updatedAt);
      }
      setCreatedAgo(prettifySeconds((Date.now() - createdAtTimestamp) / 1000));
    };
    setTimeout(() => {
      calcCreatedAgo();
    }, 1000);
  }, [
    createdAgo,
    notification.notifyTime,
    rentalRequest?.createdAt,
    rental?.createdAt,
    coffer?.updatedAt,
  ]);

  return (
    <>
      <Box
        className="flex fr ai-c"
        onClick={handleRecordClick}
        style={{ width: "100%", justifyContent: "space-between" }}
      >
        <Avatar
          src={
            collection
              ? collection.imageUrl
              : asset
              ? asset?.imageUrl ||
                asset?.gifUrl ||
                asset?.threeDUrl ||
                (themeType === "dark"
                  ? previewNotAvailableDark
                  : previewNotAvailableLight)
              : ""
          }
          sx={{ mr: "1em", borderRadius: "50%" }}
          variant="circular"
        />
        <div style={{ marginRight: "auto", width: "calc(100% - 80px)" }}>
          {message}
          {isMenu && createdAgo && (
            <Box
              sx={{
                display: "flex",
                color: "#8991A2",
                ml: "auto",
                width: "200px",
                alignItems: "center",
                marginTop: "5px",
                marginLeft: "0px",
                fontSize: "0.8rem",
              }}
            >
              {createdAgo} ago
            </Box>
          )}
        </div>
      </Box>
      {isMenu && notification.status !== NotificationStatus.Read && (
        <div style={{ width: "20px" }}>
          <Badge
            anchorOrigin={{ vertical: "top", horizontal: "right" }}
            color="info"
            className="unreadBadge"
            classes={{
              colorInfo: style["unreadBadge"],
            }}
            badgeContent=" "
          />
        </div>
      )}
    </>
  );
};

export default NotificationMessage;
