import {
  Box,
  Button,
  Container,
  Paper,
  TextField,
  Tooltip,
  Typography,
  useMediaQuery,
  CircularProgress,
} from "@mui/material";
import InfoIcon from "@mui/icons-material/InfoOutlined";
import {
  defaultNetworkId,
  getBalances,
  setWalletConnected,
  useImpersonateAccount,
  useWeb3Context,
} from "@fantohm/shared-web3";
import {
  WhatsappShareButton,
  TelegramShareButton,
  TwitterShareButton,
} from "react-share";
import { TelegramIcon, TwitterIcon, WhatsappIcon } from "react-share";
import { EarningView } from "./earning-view";
import { ReferralList } from "./referral-list";
import { copyToClipboard } from "@fantohm/shared-helpers";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { addAlert, GrowlNotification } from "../../store/reducers/app-slice";
import { getAccountAffiliateState } from "../../store/selectors/affiliate-selectors";
import { RootState } from "../../store";
import {
  getAffiliateAddresses,
  getAffiliateFees,
  getPassBonusable,
  getTotalClaimedAmounts,
} from "../../store/reducers/affiliate-slice";
import { useGetUserQuery } from "../../api/backend-api";

export const Referral = (): JSX.Element => {
  const { address, chainId, provider, connected, disconnect, connect } = useWeb3Context();
  const dispatch = useDispatch();
  const data = useSelector((state: RootState) => getAccountAffiliateState(state));
  const [referralPrefix, setReferralPrefix] = useState(window.location.origin);
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();

  const userAddress = isImpersonating ? impersonateAddress : address;

  const isDesktop = useMediaQuery("(min-width:767px)");
  const { data: userProfile, isLoading } = useGetUserQuery(userAddress, {
    skip: !userAddress,
  });
  const shareURL = "https://medium.com";

  const handleConnect = useCallback(async () => {
    if (connected) {
      await disconnect();
    } else {
      try {
        connect();
      } catch (e) {
        console.log("Connection metamask error", e);
      }
    }
  }, [connected, disconnect, connect]);

  useEffect(() => {
    dispatch(setWalletConnected(connected));
    dispatch(
      getBalances({ address: userAddress, networkId: chainId || defaultNetworkId })
    );
  }, [connected, dispatch, impersonateAddress, isImpersonating, userAddress]);

  const handleCopyReferralCode = () => {
    if (!userAddress) return;
    copyToClipboard(`${referralPrefix}?ref=${userProfile?.referralId}`);
    const notification: Partial<GrowlNotification> = {
      message: "Referral link copied to clipboard",
      duration: 1000,
    };
    dispatch(addAlert(notification));
  };

  useEffect(() => {
    setReferralPrefix(window.location.origin);
    if (userAddress && connected && provider && chainId) {
      dispatch(getAffiliateAddresses(userAddress));
      dispatch(getAffiliateFees(userAddress));
      dispatch(getPassBonusable({ provider, networkId: chainId }));
      dispatch(getTotalClaimedAmounts({ provider, networkId: chainId }));
    }
  }, [connected, provider, chainId, impersonateAddress, isImpersonating, userAddress]);

  if (isLoading) {
    return (
      <Box className="flex fr fj-c">
        <CircularProgress />
      </Box>
    );
  }
  return (
    <Container maxWidth={"lg"}>
      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: "5%",
          width: "100%",
          gridGap: "40px",
        }}
        className="referral-wrapper"
      >
        <Paper variant="elevation" elevation={6} className="referral-link-paper">
          <Typography
            variant="h5"
            component="h5"
            sx={{
              fontSize: { xs: "20px", xl: "48px" },
              justifyContent: "center",
              fontFamily: "MonumentExtended",
              alignItems: "center",
              display: "flex",
            }}
          >
            Refer a Friend to Liqd
          </Typography>
          <Box mt={2.5}>
            <Typography variant="subtitle1" component="span">
              Refer someone to Liqd and you’ll earn 35% of all fees they generate on the
              platform.
            </Typography>
          </Box>

          <Box
            display={"flex"}
            flexDirection={"row"}
            mt="50px"
            mr="auto"
            alignItems="center"
          >
            <Typography variant="subtitle2" component="span">
              Your Liqd referral link
            </Typography>
            <Box ml={1} display={"flex"}>
              <Tooltip title="Share this link in order to receive your rewards.">
                <InfoIcon />
              </Tooltip>
            </Box>
          </Box>

          {connected ? (
            <>
              <Box
                display="flex"
                alignItems={"center"}
                mt="21px"
                width="100%"
                gap={3}
                sx={{
                  flexDirection: isDesktop ? "row" : "column",
                  justifyContent: isDesktop ? "space-between" : "center",
                }}
              >
                <TextField
                  id="standard-basic"
                  label=""
                  variant="standard"
                  value={`${referralPrefix}?ref=${userProfile?.referralId}`}
                  disabled
                  fullWidth
                  style={{
                    color: "#7e9aa9",
                    border: "none",
                    backgroundColor: "#F1F5F6",
                    padding: "12px",
                    borderRadius: "18px",
                  }}
                  className="referral-link"
                />
                <Box>
                  <Button
                    variant="contained"
                    color="primary"
                    onClick={handleCopyReferralCode}
                  >
                    Copy
                  </Button>
                </Box>
              </Box>
              <Box
                sx={{
                  mt: { xs: "20px", md: "20px", display: "flex" },
                }}
                alignItems="center"
              >
                <Typography textAlign="center" variant="body2" component="span">
                  Share on Socials:
                </Typography>
                <TelegramShareButton
                  style={{ marginLeft: "10px" }}
                  url={`${referralPrefix}?ref=${userProfile?.referralId}`}
                >
                  <TelegramIcon size={32} round />
                </TelegramShareButton>
                <TwitterShareButton
                  style={{ marginLeft: "10px" }}
                  url={`${referralPrefix}?ref=${userProfile?.referralId}`}
                >
                  <TwitterIcon size={32} round />
                </TwitterShareButton>
                <WhatsappShareButton
                  style={{ marginLeft: "10px" }}
                  url={`${referralPrefix}?ref=${userProfile?.referralId}`}
                >
                  <WhatsappIcon size={32} round />
                </WhatsappShareButton>
              </Box>
            </>
          ) : (
            <Box mx={"auto"} mt="50px">
              <Button variant="contained" color="primary" onClick={handleConnect}>
                Connect Wallet
              </Button>
            </Box>
          )}
        </Paper>
        {connected && (
          <>
            <Box className="referral-link-paper">
              <EarningView />
            </Box>
            <Paper className="referral-link-paper" variant="elevation" elevation={6}>
              <ReferralList data={data?.data?.referredAddresses || []} />
            </Paper>
          </>
        )}
      </Box>
    </Container>
  );
};
export default Referral;
