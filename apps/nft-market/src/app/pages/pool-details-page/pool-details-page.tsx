/* eslint-disable jsx-a11y/img-redundant-alt */
/* eslint-disable @typescript-eslint/no-non-null-assertion */
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  Grid,
  IconButton,
  TextField,
  Typography,
} from "@mui/material";
import {
  ArrowBackOutlined,
  LaunchOutlined,
  IosShareOutlined,
  ArrowCircleDownOutlined,
  ArrowDownwardOutlined,
  CancelOutlined,
} from "@mui/icons-material";
import { BaseSyntheticEvent, useState, useMemo, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { BigNumber, utils } from "ethers";
import { useNavigate, useParams } from "react-router-dom";
import {
  prettifySeconds,
  loadErc20Balance,
  selectErc20AllowanceByAddress,
  selectErc20BalanceByAddress,
  requestErc20Allowance,
  useWeb3Context,
  getInstantLiquidityAddress,
  checkErc20Allowance,
} from "@fantohm/shared-web3";
import { EthToken, FHMBanner, OneIcon } from "@fantohm/shared/images";
import { addressEllipsis, formatCurrency } from "@fantohm/shared-helpers";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import Etherscan from "../../../assets/icons/etherscan.svg";
import Opensea from "../../../assets/icons/opensea-icon.svg";
import Share from "../../../assets/icons/share.svg";
import { desiredNetworkId } from "../../constants/network";
import { AppDispatch, RootState } from "../../store";
import { addAlert } from "../../store/reducers/app-slice";
import { selectCurrencyById } from "../../store/selectors/currency-selectors";
import {
  useInstantPools,
  useInstantDeposits,
  useInstantWithdraws,
  useInstantBorrows,
  useInstantRepays,
} from "../../hooks/use-instant-pools";
import { addLiquidity, removeLiquidity } from "../../store/reducers/instant-pool-slice";
import {
  InstantBorrow,
  InstantDeposit,
  InstantRepay,
  InstantWithdraw,
} from "../../types/backend-types";
import PageButtons from "../../components/page-buttons/page-buttons";
import style from "./pool-details-page.module.scss";

const numFormatter = (num: number, withDollar = true, precision = 2) => {
  let mid = "";
  if (num > 999 && num < 1000000) {
    mid = (num / 1000).toFixed(precision) + "k"; // convert to k for number from > 1000 < 1 million
  } else if (num > 999999 && num < 1000000000) {
    mid = (num / 1000000).toFixed(precision) + "m"; // convert to m for number from > 1 million < 1 billion
  } else if (num > 999999999) {
    mid = (num / 1000000000).toFixed(precision) + "b"; // convert to b for number from > 1 billion
  } // if value < 1000, nothing to do
  else mid = num.toFixed(precision);
  return (withDollar ? "$" : "") + mid;
};

type InstantTransaction = {
  txType: number;
} & (InstantDeposit | InstantWithdraw | InstantBorrow | InstantRepay);

const getTxUser = (tx: InstantTransaction) => {
  switch (tx.txType) {
    case 0:
      return (tx as InstantDeposit).user;
    case 1:
      return (tx as InstantWithdraw).user;
    case 2:
      return (tx as InstantBorrow).user;
    default:
      return "-";
  }
};

const getTxAmount = (tx: InstantTransaction) => {
  switch (tx.txType) {
    case 0:
      return (tx as InstantDeposit).amount;
    case 1:
      return (tx as InstantWithdraw).amount;
    case 2:
      return (tx as InstantBorrow).amount;
    default:
      return utils.parseEther("0");
  }
};

export const PoolDetailsPage = (): JSX.Element => {
  const dispatch: AppDispatch = useDispatch();
  const { address, provider } = useWeb3Context();
  const navigate = useNavigate();
  const params = useParams();
  const pid = params["pid"] || "0";
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const { pools, isLoading } = useInstantPools(pid);
  const { deposits } = useInstantDeposits(pid);
  const { withdraws } = useInstantWithdraws(pid);
  const { borrows, bDeposits } = useInstantBorrows(pid, provider);
  const { repays, loans } = useInstantRepays(pid, provider);

  const totalDeposit = deposits
    .filter((x) => x.user?.toLowerCase() === address?.toLowerCase())
    .reduce((x, y) => x.add(y.amount), BigNumber.from(0))
    .sub(
      withdraws
        .filter((x) => x.user?.toLowerCase() === address?.toLowerCase())
        .reduce((x, y) => x.add(y.amount), BigNumber.from(0))
    );

  const allDeposits = useMemo(() => {
    if (!deposits || deposits.length === 0) return [];

    const data: any = {};
    deposits.forEach((x) => {
      if (Object.keys(data).includes(x.user?.toLowerCase())) {
        data[x.user?.toLowerCase()].amount = data[x.user?.toLowerCase()].amount.add(
          x.amount
        );
        data[x.user?.toLowerCase()].time =
          data[x.user?.toLowerCase()].time.getTime() > x.time.getTime()
            ? data[x.user?.toLowerCase()].time
            : x.time;
      } else
        data[x.user?.toLowerCase()] = { amount: x.amount, user: x.user, time: x.time };
    });
    return Object.keys(data)
      .map((x) => data[x])
      .sort((x, y) => y.time.getTime() - x.time.getTime());
  }, [deposits]);

  const myDeposit = bDeposits
    .filter((x) => x.user && x.user?.toLowerCase() === address?.toLowerCase())
    .reduce((x, y) => x.add(y.amount), BigNumber.from(0));

  const transactions = useMemo(() => {
    const sortedData: InstantTransaction[] = [
      ...deposits.map((x) => ({ ...x, txType: 0 })),
      ...withdraws.map((x) => ({ ...x, txType: 1 })),
      ...borrows.map((x) => ({ ...x, txType: 2 })),
      ...repays.map((x) => ({ ...x, txType: 3 })),
    ].sort((x, y) => y.time.getTime() - x.time.getTime());
    return sortedData;
  }, [deposits, withdraws, borrows, repays]);

  const pool = {
    ...pools[0],
    imageUrl: OneIcon,
    coverUrl: FHMBanner,
    tvl: 879620,
    fee24h: 1770,
    position: 0,
    contractAddress: "0x8e411968047b4b844a102ee29e4818ba7eff226c",
    bestOffer: utils.parseEther("5.55"),
  };
  const isFullyLoaded = useMemo(() => {
    return Boolean(pool.floorPrice) && !isLoading;
  }, [pool, isLoading]);

  const [txPage, setTxPage] = useState(0);
  const [loanPage, setLoanPage] = useState(0);
  const [depositPage, setDepositPage] = useState(0);
  const [mode, setMode] = useState(0);
  const [amount, setAmount] = useState("0");
  const [isPending, setIsPending] = useState(false);

  const titleForTypes = ["Deposit", "Withdraw", "Borrow", "Repay"];

  const { user } = useSelector((state: RootState) => state.backend);

  const currency = useSelector((state: RootState) =>
    selectCurrencyById(state, "WETH_ADDRESS")
  );

  const currencyBalance = useSelector((state: RootState) =>
    selectErc20BalanceByAddress(state, {
      walletAddress: address,
      currencyAddress: currency?.currentAddress || "",
    })
  );

  useEffect(() => {
    if (!currency) return;
    dispatch(
      loadErc20Balance({
        networkId: desiredNetworkId,
        address,
        currencyAddress: currency.currentAddress,
      })
    );
  }, [currency]);

  const { requestErc20AllowanceStatus } = useSelector((state: RootState) => state.wallet);

  // select the USDB allowance provided to lending contract for this address
  const erc20Allowance = useSelector((state: RootState) =>
    selectErc20AllowanceByAddress(state, {
      walletAddress: address,
      erc20TokenAddress: currency?.currentAddress || "",
    })
  );

  // check to see if we have an approval for the amount required for this txn
  useEffect(() => {
    if (user.address && provider && !erc20Allowance) {
      dispatch(
        checkErc20Allowance({
          networkId: desiredNetworkId,
          provider,
          walletAddress: user.address,
          assetAddress: currency.currentAddress,
          lendingContractAddress: getInstantLiquidityAddress(desiredNetworkId),
        })
      );
    }
  }, [user.address, provider, currency, erc20Allowance]);

  const insufficientBalance = useMemo(() => {
    return (
      utils.parseEther(amount).isZero() ||
      (mode === 2
        ? totalDeposit.lt(utils.parseEther(amount))
        : currencyBalance && currencyBalance.lt(utils.parseEther(amount)))
    );
  }, [currencyBalance, totalDeposit, amount]);

  const insufficientAllowance = useMemo(() => {
    return !(
      utils.parseEther(amount).gt(0) &&
      erc20Allowance &&
      erc20Allowance.gte(utils.parseEther(amount))
    );
  }, [erc20Allowance, amount]);

  const handleRequestAllowance = useCallback(async () => {
    if (!provider) return;

    dispatch(
      requestErc20Allowance({
        networkId: desiredNetworkId,
        provider,
        walletAddress: user.address,
        assetAddress: currency.currentAddress,
        amount: utils.parseEther(amount),
        lendingContractAddress: getInstantLiquidityAddress(desiredNetworkId),
      })
    );
  }, [requestErc20AllowanceStatus, amount]);

  const handleAmountChange = (newAmount: string) => {
    const [integerPart, decimalPart] = newAmount.split(".");
    if (
      currency?.decimals &&
      decimalPart?.length &&
      decimalPart?.length > currency?.decimals
    ) {
      setAmount(integerPart + "." + decimalPart.substring(0, currency?.decimals));
    } else {
      setAmount(newAmount);
    }
  };

  const handleViewEtherscan = () => {
    window.open(`https://etherscan.io/address/${pool.contractAddress}`);
  };

  const handleViewOpensea = () => {
    window.open("https://opensea.io/");
  };

  const handleShare = () => alert("Share " + pool.contractAddress);

  const handleAddLiquidity = () => setMode(1);

  const handleRemoveLiquidity = () => setMode(2);

  const handleClaim = () => setMode(3);

  const onDialogClose = () => {
    setMode(0);
    setAmount("0");
  };

  const onDialogAction = async () => {
    if (mode === 1) {
      if (!provider || utils.parseEther(amount).isZero()) return;

      setIsPending(true);

      try {
        await dispatch(
          addLiquidity({
            pid,
            amount: utils.parseEther(amount).toString(),
            provider,
            networkId: desiredNetworkId,
          })
        );
        dispatch(addAlert({ message: "Add liquidity successfully." }));
      } catch (e) {
        console.log(e);
      } finally {
        onDialogClose();
        setIsPending(false);
      }
    } else if (mode === 2) {
      if (!provider || utils.parseEther(amount).isZero()) return;

      setIsPending(true);

      try {
        await dispatch(
          removeLiquidity({
            pid,
            amount: utils.parseEther(amount).toString(),
            provider,
            networkId: desiredNetworkId,
          })
        );
        dispatch(addAlert({ message: "Remove liquidity successfully." }));
      } catch (e) {
        console.log(e);
      } finally {
        onDialogClose();
        setIsPending(false);
      }
    }
  };

  const customButtonStyle = (disabled = false) => ({
    color: (disabled ? "#7E9AA9" : "white") + " !important",
    background:
      (disabled ? "#7E9AA910" : themeType === "light" ? "black" : "#374FFF") +
      " !important",
  });

  return !isFullyLoaded ? (
    <CircularProgress size={"1.75em"} />
  ) : (
    <Box className={style["poolContainer"]}>
      <Box
        className="flex fr fj-sb"
        sx={{ display: { xs: "none", sm: "flex" }, mb: { xs: "0", sm: "3em" } }}
      >
        <Box
          className="flex ai-c"
          sx={{ cursor: "pointer" }}
          onClick={() => navigate("/pools")}
        >
          <ArrowBackOutlined sx={{ color: themeType === "light" ? "black" : "white" }} />
          &nbsp; Back to Pools Overview
        </Box>
        <Box className="flex">
          <Button
            className={style["headerButton"]}
            onClick={handleAddLiquidity}
            variant="contained"
            sx={customButtonStyle()}
          >
            Add liquidity
          </Button>
          <Button
            className={style["headerButton"]}
            onClick={handleRemoveLiquidity}
            variant="contained"
            disabled={totalDeposit.isZero()}
            sx={customButtonStyle(totalDeposit.isZero())}
          >
            Remove liquidity
          </Button>
        </Box>
      </Box>
      <Grid item container columnSpacing={2} rowSpacing={4}>
        <Grid item xs={12} sm={12} md={6}>
          <Box
            sx={{
              mx: { xs: "-10px", sm: "0px" },
              borderRadius: { xs: "0", sm: "30px" },
              boxShadow: { xs: "none", sm: "0 0 10px #7e9aa92b" },
              background: themeType === "light" ? "white" : "#1B2023",
            }}
          >
            <Box
              sx={{
                height: "90px",
                borderTopLeftRadius: { xs: "0", sm: "20px" },
                borderTopRightRadius: { xs: "0", sm: "20px" },
                background: `url(${pool.coverUrl})`,
                backgroundPositionY: "40%",
                backgroundSize: "cover",
                backgroundRepeat: "none",
              }}
            />
            <Box className="flex" sx={{ flexDirection: { xs: "column", sm: "row" } }}>
              <Box className="flex fr fj-sb">
                <img
                  src={pool.imageUrl}
                  alt="image"
                  style={{
                    width: "90px",
                    height: "90px",
                    background: "gray",
                    marginTop: "-30px",
                    marginLeft: "20px",
                    borderRadius: "20px",
                    border: "4px solid white",
                  }}
                />
                <Box
                  className="flex fj-sb"
                  sx={{ display: { xs: "flex", sm: "none" }, mt: "-20px" }}
                >
                  <Box
                    className="flex fr ai-c fj-c"
                    sx={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "20px",
                      border: "5px solid white",
                      background: "white",
                      marginRight: "20px",
                    }}
                    onClick={handleViewEtherscan}
                  >
                    <img
                      style={{
                        width: "30px",
                        height: "30px",
                      }}
                      src={Etherscan}
                      alt="etherscan"
                    />
                  </Box>
                  <Box
                    className="flex fr ai-c fj-c"
                    sx={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "20px",
                      border: "5px solid white",
                      background: "white",
                      marginRight: "20px",
                    }}
                    onClick={handleViewOpensea}
                  >
                    <img
                      style={{
                        width: "30px",
                        height: "30px",
                      }}
                      src={Opensea}
                      alt="opensea"
                    />
                  </Box>
                  <Box
                    className="flex fr ai-c fj-c"
                    sx={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "20px",
                      border: "5px solid white",
                      background: "white",
                      marginRight: "20px",
                    }}
                    onClick={handleShare}
                  >
                    <img
                      style={{
                        width: "20px",
                        height: "20px",
                      }}
                      src={Share}
                      alt="share"
                    />
                  </Box>
                </Box>
              </Box>
              <Box className="flex ai-c" sx={{ mt: { xs: "1rem", sm: "0" } }}>
                <Typography sx={{ ml: "1em" }} fontWeight={600}>
                  {pool.name}
                </Typography>
                <img
                  src={BlueChip}
                  style={{
                    width: "20px",
                    marginLeft: "5px",
                  }}
                  alt="blue-chip"
                />
              </Box>
            </Box>
            <Box className="flex fr ai-c fj-sb" sx={{ px: "40px", py: "20px" }}>
              <Box>
                <Typography fontSize="14px" sx={{ color: "gray" }}>
                  TVL
                </Typography>
                <Typography fontSize="18px">{numFormatter(pool.tvl)}</Typography>
                <Typography fontSize="14px" sx={{ color: "gray", mt: "2em" }}>
                  Items
                </Typography>
                <Typography fontSize="18px">10.0k</Typography>
              </Box>
              <Box>
                <Typography fontSize="14px" sx={{ color: "gray" }}>
                  APR
                </Typography>
                <Typography fontSize="18px">{pool.fee / 100}%</Typography>
                <Typography fontSize="14px" sx={{ color: "gray", mt: "2em" }}>
                  Floor price
                </Typography>
                <Typography
                  fontSize="18px"
                  sx={{ display: "flex", alignItems: "center" }}
                >
                  <img
                    style={{
                      height: "20px",
                      width: "20px",
                      marginRight: "5px",
                    }}
                    src={EthToken}
                    alt="Ethereum Token Icon"
                  />
                  {utils.formatEther(pool.floorPrice)}
                </Typography>
              </Box>
              <Box>
                <Typography fontSize="14px" sx={{ color: "gray" }}>
                  Loan Duration
                </Typography>
                <Typography fontSize="18px">{prettifySeconds(pool.duration)}</Typography>
                <Typography fontSize="14px" sx={{ color: "gray", mt: "2em" }}>
                  Best offer
                </Typography>
                <Typography
                  fontSize="18px"
                  sx={{ display: "flex", alignItems: "center" }}
                >
                  <img
                    style={{
                      height: "20px",
                      width: "20px",
                      marginRight: "5px",
                    }}
                    src={EthToken}
                    alt="Ethereum Token Icon"
                  />
                  {utils.formatEther(pool.bestOffer)}
                </Typography>
              </Box>
            </Box>
            <Box
              className="flex fj-sb"
              sx={{ p: "20px", display: { xs: "none", sm: "flex" } }}
            >
              <Button
                className={style["viewButton"]}
                sx={{
                  color: themeType === "light" ? "black" : "white",
                  background: themeType === "light" ? "white" : "black",
                }}
                onClick={handleViewEtherscan}
                variant="outlined"
              >
                View on Etherscan&nbsp;
                <LaunchOutlined fontSize="small" />
              </Button>
              <Button
                className={style["viewButton"]}
                sx={{
                  color: themeType === "light" ? "black" : "white",
                  background: themeType === "light" ? "white" : "black",
                }}
                onClick={handleViewOpensea}
                variant="outlined"
              >
                View on Opensea&nbsp;
                <LaunchOutlined fontSize="small" />
              </Button>
              <Button
                className={style["viewButton"]}
                sx={{
                  color: themeType === "light" ? "black" : "white",
                  background: themeType === "light" ? "white" : "black",
                }}
                onClick={handleShare}
                variant="outlined"
              >
                Share this vault&nbsp;
                <IosShareOutlined fontSize="small" />
              </Button>
            </Box>
          </Box>
        </Grid>
        <Grid
          item
          xs={12}
          sx={{ display: { xs: "block", sm: "none" }, alignItems: "center" }}
        >
          <Button
            className={style["headerButton"]}
            onClick={handleAddLiquidity}
            variant="contained"
            sx={{ ...customButtonStyle(), width: "calc(100% - 30px) !important" }}
          >
            Add liquidity
          </Button>
          <Button
            className={style["headerButton"]}
            onClick={handleRemoveLiquidity}
            variant="contained"
            disabled={totalDeposit.isZero()}
            sx={{
              ...customButtonStyle(totalDeposit.isZero()),
              width: "calc(100% - 30px) !important",
              mt: "1rem",
            }}
          >
            Remove liquidity
          </Button>
        </Grid>
        <Grid item xs={12} sm={12} md={6}>
          <Box>
            <Box
              sx={{
                borderRadius: "25px",
                px: "40px",
                py: "30px",
                height: "45%",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#1B2023",
              }}
            >
              <Box className="flex fj-sb ai-c">
                <Box>
                  <Typography fontSize="14px" sx={{ color: "gray" }}>
                    Liquidity
                  </Typography>
                  <Typography fontSize="18px">
                    {formatCurrency(
                      Number(utils.formatEther(totalDeposit)) * currency?.lastPrice,
                      2
                    )}
                  </Typography>
                </Box>
                <Typography
                  fontSize="14px"
                  sx={{
                    m: "20px",
                    mr: "0px",
                    p: "10px",
                    borderRadius: "10px",
                    background: "#374FFF10",
                    color: "#374FFF",
                  }}
                >
                  {Number(utils.formatEther(myDeposit)).toFixed(2)} /{" "}
                  {Number(utils.formatEther(totalDeposit)).toFixed(2)} ETH in use
                </Typography>
              </Box>
              <Box
                className="flex fr ai-c fj-sb"
                sx={{
                  background: "#7E9AA90F",
                  borderRadius: "10px",
                  py: "10px",
                  px: "20px",
                }}
              >
                <Typography
                  fontSize="18px"
                  sx={{ display: "flex", alignItems: "center" }}
                >
                  <img
                    style={{
                      height: "20px",
                      width: "20px",
                      marginRight: "5px",
                    }}
                    src={EthToken}
                    alt="Ethereum Token Icon"
                  />
                  ETH
                </Typography>
                0.00
              </Box>
            </Box>
            <Box
              sx={{
                borderRadius: "25px",
                px: "40px",
                py: "30px",
                mt: "6%",
                height: "45%",
                boxShadow: "0 0 10px #7e9aa92b",
                background: themeType === "light" ? "white" : "#1B2023",
              }}
            >
              <Box className="flex fj-sb ai-c">
                <Box>
                  <Typography fontSize="14px" sx={{ color: "gray" }}>
                    Unclaimed fees
                  </Typography>
                  <Typography fontSize="18px">$0.00</Typography>
                </Box>
                <Button
                  sx={{
                    ...customButtonStyle(true),
                    m: "20px",
                    mr: "0px",
                    height: "40px",
                  }}
                  variant="contained"
                  disabled={true}
                  onClick={handleClaim}
                >
                  Claim
                </Button>
              </Box>
              <Box
                className="flex fr ai-c fj-sb"
                sx={{
                  background: "#7E9AA90F",
                  borderRadius: "10px",
                  py: "10px",
                  px: "20px",
                }}
              >
                <Typography
                  fontSize="18px"
                  sx={{ display: "flex", alignItems: "center" }}
                >
                  <img
                    style={{
                      height: "20px",
                      width: "20px",
                      marginRight: "5px",
                    }}
                    src={EthToken}
                    alt="Ethereum Token Icon"
                  />
                  ETH
                </Typography>
                0.00
              </Box>
            </Box>
          </Box>
        </Grid>
        {transactions.length > 0 && (
          <>
            <Grid item md={12} sm={12} xs={12}>
              <h2 style={{ marginTop: "3em" }}>Transactions</h2>
            </Grid>
            <Box sx={{ width: "100%", px: "20px", overflow: "auto" }}>
              <Grid item md={12} sm={12} xs={12} sx={{ minWidth: "800px" }}>
                <Box className="flex f ai-c fj-sb" sx={{ color: "gray", p: "30px" }}>
                  <Typography className="flex-1">Type</Typography>
                  <Typography className="flex-1">Token</Typography>
                  <Typography className="flex-1">Token amount</Typography>
                  <Typography className="flex-1">Total value</Typography>
                  <Typography className="flex-1">Account</Typography>
                  <Typography className="flex-2" sx={{ textAlign: "right" }}>
                    Time
                  </Typography>
                </Box>
              </Grid>
              <Grid item md={12} sm={12} xs={12} sx={{ minWidth: "800px" }}>
                {transactions.slice(txPage * 4, txPage * 4 + 4).map((tx, index) => (
                  <Box
                    key={`transaction-${index}`}
                    className="flex fr ai-c fj-sb "
                    sx={{
                      borderRadius: "30px",
                      p: "30px",
                      mb: "10px",
                      boxShadow: "0 0 10px #7e9aa92b",
                      background: themeType === "light" ? "white" : "#1B2023",
                    }}
                  >
                    <Typography className="flex-1 flex ai-c" sx={{ color: "#374FFF" }}>
                      <ArrowCircleDownOutlined
                        sx={{
                          transform: `rotate(-${
                            tx.txType > 0 && tx.txType < 3 ? 135 : 45
                          }deg)`,
                        }}
                      />
                      &nbsp;{titleForTypes[tx.txType]}
                    </Typography>
                    <Box className="flex-1 flex fj-fs">
                      <Typography
                        className="flex ai-c"
                        fontSize="18px"
                        sx={{
                          px: "1rem",
                          py: "0.5rem",
                          background: "#627EEA10",
                          borderRadius: "20px",
                        }}
                      >
                        <img
                          style={{
                            height: "20px",
                            width: "20px",
                            marginRight: "5px",
                          }}
                          src={EthToken}
                          alt="Ethereum Token Icon"
                        />
                        ETH
                      </Typography>
                    </Box>
                    <Typography className="flex-1">
                      {tx.txType === 3
                        ? "-"
                        : utils.formatEther(getTxAmount(tx)) + " ETH"}
                    </Typography>
                    <Typography className="flex-1">
                      {tx.txType === 3
                        ? "-"
                        : formatCurrency(
                            Number(utils.formatEther(getTxAmount(tx))) *
                              currency.lastPrice,
                            2
                          )}
                    </Typography>
                    <Typography
                      className="flex-1"
                      sx={{ color: "#374FFF", cursor: "pointer" }}
                      onClick={() =>
                        window.open("https://etherscan.io/address/" + getTxUser(tx))
                      }
                    >
                      {tx.txType === 3 ? "-" : addressEllipsis(getTxUser(tx))}
                    </Typography>
                    <Typography
                      className="flex ai-c fj-fe flex-2"
                      sx={{ textAlign: "right" }}
                    >
                      {prettifySeconds(
                        Math.round(new Date().getTime() / 1000 - tx.time.getTime() / 1000)
                      )}{" "}
                      ago &nbsp;
                      <ArrowDownwardOutlined sx={{ transform: "rotate(-135deg)" }} />
                    </Typography>
                  </Box>
                ))}
              </Grid>
            </Box>
            <Grid item md={12} sm={12} xs={12}>
              <PageButtons
                sx={{ px: "2rem" }}
                page={txPage}
                count={Math.ceil(transactions.length / 4)}
                goTo={(p) => setTxPage(p)}
              />
            </Grid>
          </>
        )}
        {loans.length > 0 && (
          <>
            <Grid item md={12} sm={12} xs={12}>
              <h2 style={{ marginTop: "3em" }}>Active loans</h2>
            </Grid>
            <Box sx={{ width: "100%", px: "20px", overflow: "auto" }}>
              <Grid item md={12} sm={12} xs={12} sx={{ minWidth: "800px" }}>
                <Box
                  className="flex f ai-c fj-sb flex-1"
                  sx={{ color: "gray", p: "30px" }}
                >
                  <Typography className="flex-1">Asset</Typography>
                  <Typography className="flex-1">Total value</Typography>
                  <Typography className="flex-1">APR</Typography>
                  <Typography className="flex-1">Duration</Typography>
                  <Typography className="flex-1">Borrower</Typography>
                  <Typography className="flex-2" sx={{ textAlign: "right" }}>
                    Due
                  </Typography>
                </Box>
              </Grid>
              <Grid item md={12} sm={12} xs={12} sx={{ minWidth: "800px" }}>
                {loans.slice(loanPage * 4, loanPage * 4 + 4).map((loan, index) => (
                  <Box
                    key={`loan-${index}`}
                    className="flex fr ai-c fj-sb "
                    sx={{
                      borderRadius: "30px",
                      p: "30px",
                      mb: "10px",
                      boxShadow: "0 0 10px #7e9aa92b",
                      background: themeType === "light" ? "white" : "#1B2023",
                    }}
                  >
                    <Typography className="flex-1">Azuki 43483</Typography>
                    <Box className="flex-1 flex fj-fs">
                      <Typography
                        className="flex ai-c"
                        fontSize="18px"
                        sx={{
                          px: "1rem",
                          py: "0.5rem",
                          background: "#627EEA10",
                          borderRadius: "20px",
                        }}
                      >
                        <img
                          style={{
                            height: "20px",
                            width: "20px",
                            marginRight: "5px",
                          }}
                          src={EthToken}
                          alt="Ethereum Token Icon"
                        />
                        {utils.formatEther(loan.loanAmount)}
                      </Typography>
                    </Box>
                    <Typography className="flex-1">10%</Typography>
                    <Typography className="flex-1">
                      {prettifySeconds(loan.endTime - loan.startTime)}
                    </Typography>
                    <Typography
                      className="flex-1 flex ai-c"
                      sx={{ color: "#374FFF", cursor: "pointer" }}
                      onClick={() =>
                        window.open("https://etherscan.io/address/" + loan.borrower)
                      }
                    >
                      {addressEllipsis(loan.borrower)}
                      <ArrowDownwardOutlined sx={{ transform: "rotate(-135deg)" }} />
                    </Typography>
                    <Typography
                      className="flex ai-c fj-fe flex-2"
                      sx={{ textAlign: "right" }}
                    >
                      {new Date(loan.endTime * 1000).toLocaleString()}
                    </Typography>
                  </Box>
                ))}
              </Grid>
            </Box>
            <Grid item md={12} sm={12} xs={12}>
              <PageButtons
                sx={{ px: "2rem" }}
                page={loanPage}
                count={Math.ceil(loans.length / 4)}
                goTo={(p) => setLoanPage(p)}
              />
            </Grid>
          </>
        )}
        <Grid item md={6} sm={12} xs={12}>
          <h2 style={{ marginTop: "3em" }}>Deposits</h2>
          <Box sx={{ width: "100%", px: "20px", overflow: "auto" }}>
            <Grid item md={12} sm={12} xs={12} sx={{ minWidth: "500px" }}>
              <Box className="flex f ai-c fj-sb flex-1" sx={{ color: "gray", p: "30px" }}>
                <Typography className="flex-1">Lender</Typography>
                <Typography className="flex-1">Total value</Typography>
                <Typography className="flex-1">Date</Typography>
              </Box>
            </Grid>
            <Grid item md={12} sm={12} xs={12} sx={{ minWidth: "500px" }}>
              {allDeposits
                .slice(depositPage * 4, depositPage * 4 + 4)
                .map((deposit, index) => (
                  <Box
                    key={`deposit-${index}`}
                    className="flex fr ai-c fj-sb "
                    sx={{
                      borderRadius: "30px",
                      p: "30px",
                      mb: "10px",
                      boxShadow: "0 0 10px #7e9aa92b",
                      background: themeType === "light" ? "white" : "#1B2023",
                    }}
                  >
                    <Typography
                      className="flex-1 flex ai-c"
                      sx={{ color: "#374FFF", cursor: "pointer" }}
                      onClick={() =>
                        window.open("https://etherscan.io/address/" + deposit.user)
                      }
                    >
                      {deposit.user?.toLowerCase() === address?.toLowerCase()
                        ? "You"
                        : addressEllipsis(deposit.user)}
                      <ArrowDownwardOutlined sx={{ transform: "rotate(-135deg)" }} />
                    </Typography>
                    <Box className="flex-1 flex fj-fs">
                      <Typography
                        className="flex ai-c"
                        fontSize="18px"
                        sx={{
                          px: "1rem",
                          py: "0.5rem",
                          background: "#627EEA10",
                          borderRadius: "20px",
                        }}
                      >
                        <img
                          style={{
                            height: "20px",
                            width: "20px",
                            marginRight: "5px",
                          }}
                          src={EthToken}
                          alt="Ethereum Token Icon"
                        />
                        {utils.formatEther(deposit.amount)}
                      </Typography>
                    </Box>
                    <Typography className="flex-1">
                      {deposit.time.toLocaleString()}
                    </Typography>
                  </Box>
                ))}
            </Grid>
          </Box>
          <PageButtons
            sx={{ px: "2rem" }}
            page={depositPage}
            count={Math.ceil(allDeposits.length / 4)}
            goTo={(p) => setDepositPage(p)}
          />
        </Grid>
        <Grid item md={6} sx={{ display: { xs: "none", md: "block" } }}>
          <h2 style={{ marginTop: "3em" }}>FAQs</h2>
          <Box
            sx={{
              p: "30px",
              mt: "100px",
              borderRadius: "40px",
              boxShadow: "0 0 10px #7e9aa92b",
            }}
          >
            <Typography sx={{ mb: "0.5rem" }}>How does this work?</Typography>
            <Typography fontSize="small" sx={{ color: "#8FA0C3" }}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aliquam posuere
              iaculis magna, quis sodales justo fringilla a. Nulla facilisi. Curabitur
              aliquam finibus nulla egestas fermentum. Integer placerat hendrerit
              imperdiet. Vivamus mattis rhoncus pulvinar. Vivamus ullamcorper augue id
              nunc tempus, sed imperdiet est suscipit.
            </Typography>
          </Box>
          <Box
            sx={{
              p: "30px",
              mt: "20px",
              borderRadius: "40px",
              boxShadow: "0 0 10px #7e9aa92b",
            }}
          >
            <Typography sx={{ mb: "0.5rem" }}>Where do my funds go?</Typography>
            <Typography fontSize="small" sx={{ color: "#8FA0C3" }}>
              Lorem ipsum dolor sit amet, consectetur adipiscing elit. Aliquam posuere
              iaculis magna, quis sodales justo fringilla a. Nulla facilisi. Curabitur
              aliquam finibus nulla egestas fermentum. Integer placerat hendrerit
              imperdiet. Vivamus mattis rhoncus pulvinar. Vivamus ullamcorper augue id
              nunc tempus, sed imperdiet est suscipit.
            </Typography>
          </Box>
        </Grid>
      </Grid>
      {mode > 0 && (
        <Dialog
          open
          fullWidth
          sx={{ p: "1.5em" }}
          className={style["dialogContainer"]}
          onClose={onDialogClose}
        >
          <Box className="flex fr fj-c">
            <h1 style={{ margin: "0 0 0.5em 0" }}>
              {["", "Add liquidity", "Remove liquidity", "Claim"][mode]}
            </h1>
          </Box>
          <Box className="flex fr fj-fe" sx={{ position: "absolute", right: "16px" }}>
            <IconButton onClick={onDialogClose}>
              <CancelOutlined sx={{ color: "#7E9AA9" }} />
            </IconButton>
          </Box>
          <Box
            className={`flex fc ${style["body"]}`}
            sx={{ borderTop: "1px solid #aaaaaa", p: "1em" }}
          >
            <Box className="flex fc" sx={{ mt: "1em", mb: mode === 1 ? "0" : "1em" }}>
              <Box className="flex fj-sb" sx={{ mb: "0.5em" }}>
                <Typography>
                  {["", "Deposit amount", "Amount to withdraw", "Claimable amount"][mode]}
                </Typography>
                <Typography fontSize="14px" sx={{ color: "gray" }}>
                  {["", "Balance: ", "Available position: ", ""][mode] +
                    [
                      "",
                      utils.formatEther(currencyBalance),
                      utils.formatEther(totalDeposit),
                      "",
                    ][mode]}{" "}
                  ETH
                </Typography>
              </Box>
              <Box className={`flex fr ai-c ${style["valueContainer"]}`}>
                <Box className={`flex fr ai-c ${style["leftSide"]}`}>
                  <Box className="flex fr ai-c">
                    <img
                      style={{ height: "28px", width: "28px", marginRight: "5px" }}
                      src={EthToken}
                      alt="Ethereum Token Icon"
                    />
                    ETH
                  </Box>
                </Box>
                <Box className={`flex fr ${style["rightSide"]}`}>
                  <TextField
                    type="number"
                    value={amount}
                    onChange={(e: BaseSyntheticEvent) =>
                      handleAmountChange(e.target.value)
                    }
                    variant="standard"
                    InputProps={{
                      disableUnderline: true,
                    }}
                  />
                  <Typography className={style["amountField"]}>
                    {!!currency &&
                      formatCurrency(Number(amount) * currency?.lastPrice, 2)}
                  </Typography>
                </Box>
              </Box>
            </Box>
            {mode === 1 && (
              <Box
                className="flex fr ai-c fj-sb"
                sx={{
                  borderRadius: "20px",
                  border: "1px solid #374FFF",
                  p: "20px",
                  my: "1em",
                }}
              >
                <Typography>Your share of the vault:</Typography>
                <Typography sx={{ color: "#374FFF" }}>0.0%</Typography>
              </Box>
            )}
            {isPending || requestErc20AllowanceStatus === "loading" ? (
              <Button variant="contained" disabled>
                <CircularProgress size={"1.75em"} />
              </Button>
            ) : mode === 1 && insufficientAllowance ? (
              <Button
                variant="contained"
                onClick={handleRequestAllowance}
                disabled={utils.parseEther(amount).isZero()}
                sx={{ ...customButtonStyle(utils.parseEther(amount).isZero()) }}
              >
                Approve ETH
              </Button>
            ) : (
              <Button
                variant="contained"
                onClick={onDialogAction}
                disabled={insufficientBalance}
                sx={customButtonStyle(insufficientBalance)}
              >
                {["", "Add liquidity", "Remove liquidity", "Claim"][mode]}
              </Button>
            )}
          </Box>
        </Dialog>
      )}
    </Box>
  );
};

export default PoolDetailsPage;
