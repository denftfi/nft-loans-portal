import {
  useState,
  useCallback,
  MouseEvent,
  BaseSyntheticEvent,
  Dispatch,
  SetStateAction,
  useMemo,
  useEffect,
} from "react";
import { PaperTable, PaperTableCell, PaperTableHead } from "@fantohm/shared-ui-themes";
import {
  CloseOutlined,
  FilterListOutlined,
  QueryBuilderOutlined,
  TrendingUpOutlined,
} from "@mui/icons-material";
import {
  Box,
  Button,
  CircularProgress,
  Container,
  Popover,
  Select,
  TableBody,
  TableRow,
  TextField,
  styled,
  useMediaQuery,
  useTheme,
  MenuItem,
  SelectChangeEvent,
} from "@mui/material";
import { BigNumber } from "ethers";
import { Asset, COffer } from "../../types/backend-types";
import { COfferListItem } from "./coffer-list-item";
import {
  getBigNumberAmount,
  getErc20CurrencyFromAddress,
} from "../../helpers/erc20Currency";
import {
  useWeb3Context,
  AllowanceType,
  selectErc20AllowanceByAddresses,
  checkErc20Allowance,
  getLendingAddressConfig,
  requestErc20Allowance,
} from "@fantohm/shared-web3";
import { useDispatch, useSelector } from "react-redux";
import PageButtons from "../page-buttons/page-buttons";
import { desiredNetworkId } from "../../constants/network";
import { AppDispatch, RootState } from "../../store";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import style from "./coffers-list.module.scss";

const StyledTextField = styled(TextField)(({ theme }) => ({
  p: "10px",
  width: "70px",
  borderRadius: "15px",
  border: "1px solid #7E9AA936",
  "& .MuiInput-input": {
    textAlign: "center",
  },
}));

const StyledCloseIcon = styled(CloseOutlined)(({ theme }) => ({
  borderRadius: "50%",
  border: "1px solid #7E9AA936",
}));

export enum COffersListFields {
  ASSET = "Asset",
  NAME = "Name",
  LENDER_ADDRESS = "Lender",
  BORROWER_ADDRESS = "Borrower",
  OFFERED_BY = "Offered by",
  OFFER_VALUE = "Offer value",
  REPAYMENT = "Repayment",
  APR = "APR",
  DURATION = "Duration",
  EXPIRE = "Expires",
  TIME = "Offer made",
}

export interface COffersListProps {
  isLender?: boolean;
  asset?: Asset;
  coffers: COffer[];
  fields: COffersListFields[];
}

export const COffersList = ({
  asset,
  isLender,
  coffers,
  fields,
}: COffersListProps): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();

  const [isPending, setIsPending] = useState(false);
  const [lowerOffer, setLowerOffer] = useState("0");
  const [upperOffer, setUpperOffer] = useState("0");
  const [lowerAPR, setLowerAPR] = useState("0");
  const [upperAPR, setUpperAPR] = useState("0");
  const [lowerDuration, setLowerDuration] = useState("0");
  const [upperDuration, setUpperDuration] = useState("0");
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState(0);
  const [popoverElement, setPopoverElement] = useState<null | HTMLElement>(null);
  const [selectedCurrency, setSelectedCurrency] = useState("wETH");

  const { address, connected, provider, chainId } = useWeb3Context();
  const { authSignature } = useSelector((state: RootState) => state.backend);

  // currency info
  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, `${selectedCurrency.toUpperCase()}_ADDRESS`)
  );

  const theme = useTheme();
  const isSmall = useMediaQuery(theme.breakpoints.down("sm"));

  const handleCurrencyChange = (event: SelectChangeEvent<string>) => {
    setSelectedCurrency(event.target.value);
  };

  const handlePopoverClose = () => {
    setPopoverElement(null);
    setMode(0);
  };

  const handleOfferClick = (event: MouseEvent<HTMLElement>) => {
    setPopoverElement(event.currentTarget);
    setMode(1);
  };

  const handleOfferClear = () => {
    setLowerOffer("0");
    setUpperOffer("0");
  };

  const handleAPRClick = (event: MouseEvent<HTMLElement>) => {
    setPopoverElement(event.currentTarget);
    setMode(2);
  };

  const handleAPRClear = () => {
    setLowerAPR("0");
    setUpperAPR("0");
  };

  const handleDurationClick = (event: MouseEvent<HTMLElement>) => {
    setPopoverElement(event.currentTarget);
    setMode(3);
  };

  const handleDurationClear = () => {
    setLowerDuration("0");
    setUpperDuration("0");
  };

  const handleInputChange = (action: Dispatch<SetStateAction<string>>, value: string) => {
    if (/^[0-9\b.]+$/.test(value) || value === "") action(value);
  };

  const getFloatValue = (value: string) => {
    const ret = parseFloat(value);
    return isNaN(ret) ? 0 : ret;
  };

  const filteredCOffers = useMemo(() => {
    if (!coffers || coffers.length === 0) return [];

    let result = [...coffers];
    if (getFloatValue(lowerOffer) + getFloatValue(upperOffer) > 0 && mode !== 1) {
      result = result.filter((x) => {
        return (
          ((x.term.usdPrice || 0) >= getFloatValue(lowerOffer) &&
            (x.term.usdPrice || 0) <= getFloatValue(upperOffer)) ||
          ((x.term.usdPrice || 0) >= getFloatValue(upperOffer) &&
            (x.term.usdPrice || 0) <= getFloatValue(lowerOffer))
        );
      });
    }
    if (getFloatValue(lowerAPR) + getFloatValue(upperAPR) > 0 && mode !== 2) {
      result = result.filter(
        (x) =>
          (x.term.apr >= getFloatValue(lowerAPR) &&
            x.term.apr <= getFloatValue(upperAPR)) ||
          (x.term.apr >= getFloatValue(upperAPR) && x.term.apr <= getFloatValue(lowerAPR))
      );
    }
    if (getFloatValue(lowerDuration) + getFloatValue(upperDuration) > 0 && mode !== 3) {
      result = result.filter(
        (x) =>
          (x.term.duration >= getFloatValue(lowerDuration) &&
            x.term.duration <= getFloatValue(upperDuration)) ||
          (x.term.duration >= getFloatValue(upperDuration) &&
            x.term.duration <= getFloatValue(lowerDuration))
      );
    }
    return result;
  }, [
    coffers,
    lowerOffer,
    upperOffer,
    lowerAPR,
    upperAPR,
    lowerDuration,
    upperDuration,
    mode,
  ]);

  const { platformFees } = useSelector((state: RootState) => state.wallet);

  const groupedOffers = useMemo(() => {
    const initialValue: AllowanceType = {};
    return (coffers || [])
      .filter((x) => x.lender.address.toLowerCase() === address.toLowerCase())
      .reduce((result, x) => {
        const amount = getBigNumberAmount(x.term.currencyAddress, x.term.amount);
        if (Object.keys(result).includes(x.term.currencyAddress))
          result[x.term.currencyAddress] = result[x.term.currencyAddress].add(amount);
        else result[x.term.currencyAddress] = amount;
        return result;
      }, initialValue);
  }, [coffers]);

  const erc20Allowances = useSelector((state: RootState) =>
    selectErc20AllowanceByAddresses(state, {
      walletAddress: address,
      erc20TokenAddresses: Object.keys(groupedOffers),
    })
  );

  const insufficientCurrencies = useMemo(() => {
    const data: string[] = [];
    Object.keys(groupedOffers).forEach((currencyAddress) => {
      const fee = platformFees[currencyAddress]
        ? BigNumber.from(platformFees[currencyAddress])
            .mul(groupedOffers[currencyAddress])
            .div(10000)
        : BigNumber.from("0");

      if (
        !erc20Allowances[currencyAddress] ||
        groupedOffers[currencyAddress].add(fee).gt(erc20Allowances[currencyAddress])
      )
        data.push(currencyAddress);
    });
    return data;
  }, [groupedOffers, erc20Allowances]);

  const isWalletConnected = useMemo(() => {
    return address && authSignature && connected && chainId === desiredNetworkId;
  }, [address, authSignature, connected, chainId]);

  useEffect(() => {
    if (isWalletConnected && provider) {
      Object.keys(groupedOffers).forEach((currency) => {
        return dispatch(
          checkErc20Allowance({
            networkId: desiredNetworkId,
            provider,
            walletAddress: address,
            assetAddress: currency,
            lendingContractAddress:
              getLendingAddressConfig(desiredNetworkId).currentVersion,
          })
        );
      });
    }
  }, [isWalletConnected, address, groupedOffers]);

  // request allowance necessary to create loan with these term
  const handleIncreaseAllowance = useCallback(async () => {
    if (provider && address) {
      setIsPending(true);

      try {
        const fee = platformFees[currency.currentAddress]
          ? BigNumber.from(platformFees[currency.currentAddress])
              .mul(groupedOffers[currency.currentAddress])
              .div(10000)
          : BigNumber.from("0");

        await dispatch(
          requestErc20Allowance({
            networkId: desiredNetworkId,
            provider,
            walletAddress: address,
            assetAddress: currency?.currentAddress,
            amount: groupedOffers[currency.currentAddress].add(fee),
            lendingContractAddress:
              getLendingAddressConfig(desiredNetworkId).currentVersion,
          })
        );
      } catch (e) {
        console.log(e);
      } finally {
        setIsPending(false);
      }
    }
  }, [address, groupedOffers, provider, currency]);

  if (!coffers || coffers.length === 0) return <Box />;

  return (
    <>
      <Container sx={{ mt: "30px" }}>
        <Box className="flex fr ai-c fj-sb">
          <h2 className={style["title"]}>
            {isLender
              ? "Active collection offers as a lender"
              : "Collection offers received"}{" "}
            ({!!coffers && coffers.length})
          </h2>
          {isLender && insufficientCurrencies.length > 0 && (
            <Box className="flex fr ai-c">
              <Select
                value={currency?.symbol}
                onChange={handleCurrencyChange}
                variant="standard"
                sx={{ background: "transparent" }}
                className="borderless"
              >
                {insufficientCurrencies.map((currencyAddress) => {
                  const currencyDetails = getErc20CurrencyFromAddress(currencyAddress);
                  // Hide usdb
                  if (currencyDetails.tokenId.toLowerCase() === "usdb_address") {
                    return null;
                  }
                  return (
                    <MenuItem
                      value={currencyDetails.symbol}
                      key={`currency-option-item-${currencyDetails.tokenId}`}
                    >
                      <Box className="flex fr ai-c">
                        <img
                          style={{ height: "28px", width: "28px", marginRight: "5px" }}
                          src={currencyDetails.icon}
                          alt={`${currencyDetails.symbol} Token Icon`}
                        />
                        {currencyDetails.symbol}
                      </Box>
                    </MenuItem>
                  );
                })}
              </Select>
              <Button
                variant="contained"
                sx={{ height: "40px", ml: "20px", px: isPending ? "50px" : "15px" }}
                disabled={isPending}
                onClick={handleIncreaseAllowance}
              >
                {isPending ? <CircularProgress size="1.75em" /> : "Increase Allowance"}
              </Button>
            </Box>
          )}
          {!isLender && (
            <Box className="flex ai-c">
              <Box
                className="flex fr ai-c"
                onClick={handleOfferClick}
                sx={{
                  cursor: "pointer",
                  borderRadius: "10px",
                  height: "50px",
                  border: "1px solid #7E9AA936",
                  mx: "0.5rem",
                  px: "0.5rem",
                }}
              >
                <FilterListOutlined
                  sx={{ width: "30px", height: "30px", mr: "0.5rem" }}
                />
                {getFloatValue(lowerOffer) + getFloatValue(upperOffer) > 0 && mode !== 1
                  ? `${getFloatValue(lowerOffer).toFixed(2)} - ${getFloatValue(
                      upperOffer
                    ).toFixed(2)}`
                  : "Offer value"}
                &nbsp;
                {getFloatValue(lowerOffer) + getFloatValue(upperOffer) > 0 &&
                  mode !== 1 && <StyledCloseIcon onClick={handleOfferClear} />}
              </Box>
              <Box
                className="flex fr ai-c"
                onClick={handleAPRClick}
                sx={{
                  cursor: "pointer",
                  borderRadius: "10px",
                  height: "50px",
                  border: "1px solid #7E9AA936",
                  mx: "0.5rem",
                  px: "0.5rem",
                }}
              >
                <TrendingUpOutlined
                  sx={{ width: "30px", height: "30px", mr: "0.5rem" }}
                />
                {getFloatValue(lowerAPR) + getFloatValue(upperAPR) > 0 && mode !== 2
                  ? `${getFloatValue(lowerAPR).toFixed(2)} - ${getFloatValue(
                      upperAPR
                    ).toFixed(2)}`
                  : "APR"}
                &nbsp;
                {getFloatValue(lowerAPR) + getFloatValue(upperAPR) > 0 && mode !== 2 && (
                  <StyledCloseIcon onClick={handleAPRClear} />
                )}
              </Box>
              <Box
                className="flex fr ai-c"
                onClick={handleDurationClick}
                sx={{
                  cursor: "pointer",
                  borderRadius: "10px",
                  height: "50px",
                  border: "1px solid #7E9AA936",
                  mx: "0.5rem",
                  px: "0.5rem",
                }}
              >
                <QueryBuilderOutlined
                  sx={{ width: "30px", height: "30px", mr: "0.5rem" }}
                />
                {getFloatValue(lowerDuration) + getFloatValue(upperDuration) > 0 &&
                mode !== 3
                  ? `${getFloatValue(lowerDuration).toFixed(2)} - ${getFloatValue(
                      upperDuration
                    ).toFixed(2)}`
                  : "Duration"}
                &nbsp;
                {getFloatValue(lowerDuration) + getFloatValue(upperDuration) > 0 &&
                  mode !== 3 && <StyledCloseIcon onClick={handleDurationClear} />}
              </Box>
            </Box>
          )}
        </Box>
        <Popover
          open={Boolean(popoverElement)}
          anchorEl={popoverElement}
          onClose={handlePopoverClose}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
          disableScrollLock={true}
        >
          {["Offer value", "APR", "Duration"][mode - 1]}
          <Box className="flex fr ai-c fj-sb" sx={{ mt: "5px" }}>
            <StyledTextField
              value={[lowerOffer, lowerAPR, lowerDuration][mode - 1]}
              onChange={(e: BaseSyntheticEvent) =>
                handleInputChange(
                  [setLowerOffer, setLowerAPR, setLowerDuration][mode - 1],
                  e.target.value
                )
              }
              variant="standard"
              InputProps={{ disableUnderline: true }}
            />
            <Box
              sx={{ height: "1px", width: "20px", mx: "10px", background: "#7E9AA936" }}
            />
            <StyledTextField
              value={[upperOffer, upperAPR, upperDuration][mode - 1]}
              onChange={(e: BaseSyntheticEvent) =>
                handleInputChange(
                  [setUpperOffer, setUpperAPR, setUpperDuration][mode - 1],
                  e.target.value
                )
              }
              variant="standard"
              InputProps={{ disableUnderline: true }}
            />
          </Box>
        </Popover>
      </Container>
      <Container
        className={style["offerContainer"]}
        sx={{
          overflow: "auto",
          scrollbarWidth: "thin",
          "&::-webkit-scrollbar": {
            width: "0.4em",
          },
          "&::-webkit-scrollbar-track": {
            background: "transparent",
            borderRadius: "50px",
          },
          "&::-webkit-scrollbar-thumb": {
            backgroundColor: "#374FFF",
            borderRadius: "50px",
          },
        }}
      >
        <PaperTable>
          <PaperTableHead>
            <TableRow>
              {fields.map((field: COffersListFields, index: number) => (
                <PaperTableCell
                  key={`offer-table-header-${index}`}
                  className={style["offersHead"]}
                  sx={index === fields.length - 1 && !isSmall ? { float: "right" } : {}}
                >
                  {field}
                </PaperTableCell>
              ))}
            </TableRow>
          </PaperTableHead>
          <TableBody>
            {filteredCOffers
              .slice(page * 5, page * 5 + 5)
              .map((coffer: COffer, index: number) => (
                <COfferListItem
                  isLender={isLender}
                  asset={asset}
                  key={`offer-${index}`}
                  coffer={coffer}
                  fields={fields}
                />
              ))}
          </TableBody>
        </PaperTable>
        <PageButtons
          sx={{ px: "2rem", my: "0.5rem" }}
          page={page}
          count={Math.ceil(filteredCOffers.length / 5)}
          goTo={(p) => setPage(p)}
        />
      </Container>
    </>
  );
};

export default COffersList;
