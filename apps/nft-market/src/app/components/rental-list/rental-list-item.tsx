import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import { Avatar, Box, Chip, Tooltip } from "@mui/material";
import ArrowOutwardIcon from "@mui/icons-material/NorthEast";
import { PaperTableCell, PaperTableRow } from "@fantohm/shared-ui-themes";
import { addressEllipsis, formatDateTimeString } from "@fantohm/shared-helpers";
import { Rental } from "../../types/backend-types";
import { RootState } from "../../store";
import { useWeb3Context } from "@fantohm/shared-web3";
import style from "./rental-list.module.scss";
import SimpleProfile from "../simple-profile/simple-profile";
import { selectCurrencyByAddress } from "../../store/selectors/currency-selectors";
import { RentalListFields } from "./rental-list";
import ArrowUpRight from "../../../assets/icons/arrow-right-up.svg";
import WhiteArrowUpRight from "../../../assets/images/arrow-top-right-white.png";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";

export type RentalListItemProps = {
  rental: Rental;
  fields?: RentalListFields[];
};

const oneMin = 60;
const oneHour = 60 * oneMin;
const oneDay = 24 * oneHour;
const oneWeek = oneDay * 7;
const oneMonth = oneDay * 30;

export const RentalListItem = ({ rental, fields }: RentalListItemProps): JSX.Element => {
  const offer = rental.request;
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const { address } = useWeb3Context();
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, offer.payCurrency)
  );
  const isLender = rental.lender.address?.toLowerCase() === address?.toLowerCase();
  const isBorrower = rental.borrower.address?.toLowerCase() === address?.toLowerCase();

  const getDuration = (duration: number) => {
    if (duration % oneMonth === 0) {
      return `${duration / oneMonth} months`;
    }
    if (duration % oneWeek === 0) {
      return `${duration / oneWeek} weeks`;
    }
    return `${duration / oneDay} days`;
  };

  const payAmount = parseFloat(offer.payAmount) / Math.pow(10, currency.decimals || 0);

  const getFieldData = (field: RentalListFields): JSX.Element | string => {
    switch (field) {
      case RentalListFields.ASSET:
        return (
          <Avatar
            src={
              offer.asset?.imageUrl ||
              offer.asset?.gifUrl ||
              offer.asset?.threeDUrl ||
              (themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight)
            }
          />
        );
      case RentalListFields.NAME:
        return (
          <Link
            to={`/asset/${offer.asset?.assetContractAddress}/${offer.asset?.tokenId}?rental-debug=true`}
          >
            {offer.asset?.name || ""}
          </Link>
        );
      case RentalListFields.OFFERED_BY:
        return <SimpleProfile address={offer.borrower.address} />;
      case RentalListFields.TOTAL_VALUE:
        return (
          <Box sx={{ display: "flex" }}>
            <Tooltip title={currency?.name || ""}>
              <img
                src={currency?.icon || ""}
                alt={currency?.symbol || ""}
                style={{
                  height: "20px",
                  width: "20px",
                  marginRight: "5px",
                  marginBottom: "4px",
                }}
              />
            </Tooltip>
            <Tooltip title={`~ $${offer.payAmountUSD}`}>
              <span>{payAmount.toFixed(2)} </span>
            </Tooltip>
          </Box>
        );
      case RentalListFields.DURATION: {
        return getDuration(offer.rentalDuration);
      }
      case RentalListFields.PER_DAY: {
        return (
          <Box sx={{ display: "flex" }}>
            <Tooltip title={currency?.name || ""}>
              <img
                src={currency?.icon || ""}
                alt={currency?.symbol || ""}
                style={{
                  height: "20px",
                  width: "20px",
                  marginRight: "5px",
                  marginBottom: "4px",
                }}
              />
            </Tooltip>
            <Tooltip
              title={`~ $${(
                parseFloat(offer.payAmountUSD) /
                (offer.rentalDuration / oneDay)
              ).toFixed(2)}`}
            >
              <span>{(payAmount / (offer.rentalDuration / oneDay)).toFixed(2)} </span>
            </Tooltip>
          </Box>
        );
      }
      case RentalListFields.DUE: {
        return formatDateTimeString(new Date(rental.expireAt));
      }
      case RentalListFields.OFFER_MADE: {
        const duration =
          (new Date().getTime() - new Date(offer.rentalCreatedAt).getTime()) / 1000;
        if (duration <= 0) {
          return `just now`;
        }

        if (duration >= oneMonth) {
          return `${Math.round(duration / oneMonth)} months ago`;
        }
        if (duration >= oneWeek) {
          return `${Math.round(duration / oneWeek)} weeks ago`;
        }
        if (duration >= oneDay) {
          return `${Math.round(duration / oneDay)} days ago`;
        }
        if (duration >= oneHour) {
          return `${Math.round(duration / oneHour)} hours ago`;
        }
        if (duration >= oneMin) {
          return `${Math.round(duration / oneMin)} minutes ago`;
        }
        return `${duration} seconds ago`;
      }
      case RentalListFields.LENDER_ADDRESS: {
        return (
          <a href={`https://etherscan.io/address/${rental.lender.address}`}>
            {isLender ? (
              "You"
            ) : (
              <Box sx={{ display: "flex" }}>
                {addressEllipsis(rental.lender.address)}{" "}
                <img
                  src={themeType === "light" ? ArrowUpRight : WhiteArrowUpRight}
                  alt="arrow pointing up and to the right"
                  style={{ height: "16px", width: "16px" }}
                />
              </Box>
            )}
          </a>
        );
      }
      case RentalListFields.BORROWER_ADDRESS: {
        return (
          <a href={`https://etherscan.io/address/${rental.borrower.address}`}>
            {isBorrower ? (
              "You"
            ) : (
              <Box sx={{ display: "flex" }}>
                {addressEllipsis(rental.borrower.address)}{" "}
                <img
                  src={themeType === "light" ? ArrowUpRight : WhiteArrowUpRight}
                  alt="arrow pointing up and to the right"
                  style={{ height: "16px", width: "16px" }}
                />
              </Box>
            )}
          </a>
        );
      }
      case RentalListFields.RENTAL_WALLET_ADDRESS: {
        return (
          <a href={`/rental-wallet/${rental.rentalWallet}`}>
            <Box sx={{ display: "flex" }}>
              {addressEllipsis(rental.rentalWallet)}{" "}
              <img
                src={themeType === "light" ? ArrowUpRight : WhiteArrowUpRight}
                alt="arrow pointing up and to the right"
                style={{ height: "16px", width: "16px" }}
              />
            </Box>
          </a>
        );
      }
      case RentalListFields.STATUS: {
        if (new Date(rental.expireAt).getTime() < new Date().getTime()) {
          return (
            <Chip
              label={"Expired"}
              sx={{
                fontSize: "0.875em",
                backgroundColor: "black",
                color: "#fff",
              }}
            ></Chip>
          );
        }
        return (
          <Chip
            label={"Escrow"}
            sx={{
              fontSize: "0.875em",
              backgroundColor: "black",
              color: "#fff",
            }}
          ></Chip>
        );
      }
      default:
        return "?";
    }
  };
  return (
    <PaperTableRow className={style["row"]}>
      {fields?.map((field: RentalListFields, index: number) => (
        <PaperTableCell className={style["offerElem"]}>
          <Box className="flex fr ai-c" style={{ justifyContent: "center" }}>
            {getFieldData(field)}
          </Box>
        </PaperTableCell>
      ))}
    </PaperTableRow>
  );
};
