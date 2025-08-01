import { Avatar, Box, Button, CircularProgress, Container } from "@mui/material";
import { SetStateAction, useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { useParams } from "react-router-dom";
// eslint-disable-next-line node/no-extraneous-import
import type WalletConnect from "@walletconnect/client";
import { IClientMeta } from "@walletconnect/types";
import { useGetNftAssetQuery } from "../../api/backend-api";
import { RootState } from "../../store";
import { selectAssetByAddress } from "../../store/selectors/asset-selectors";
import style from "./rental-wallet-page.module.scss";
import BlueChip from "../../../assets/icons/blue-chip.svg";
import previewNotAvailableDark from "../../../assets/images/preview-not-available-dark.png";
import previewNotAvailableLight from "../../../assets/images/preview-not-available-light.png";
import {
  liqdRentalWallet,
  ierc721Abi,
  useWeb3Context,
  liqdRentalVault,
  getLiqdRentalVaultAddress,
  defaultNetworkId,
} from "@fantohm/shared-web3";
import { ethers, Transaction } from "ethers";

export const LOCAL_STORAGE_URI_KEY = "fantohmAppWcUri";

enum WalletConnectStatus {
  NONE,
  CONNECTED,
  DISCONNECTED,
}

interface IWcClientData extends IClientMeta {
  address?: string;
}

export const RentalWalletPage = (): JSX.Element => {
  // const contractAddress = "0x8E411968047b4b844A102eE29E4818Ba7eff226C";
  // const tokenId = "136";

  const params = useParams();
  const { address, chainId, provider } = useWeb3Context();
  const rentalWalletAddress = params["walletAddress"];
  const themeType = useSelector((state: RootState) => state.theme.mode);
  const [contractAddress, setContractAddress] = useState("");
  const [tokenId, setTokenId] = useState("");
  const [owner, setOwner] = useState("");
  const [hasNFT, setHasNFT] = useState(false);
  const [isRentalExpired, setIsRentalExpired] = useState(false);
  const [connected, setConnected] = useState<WalletConnectStatus>(0);
  const [rentalNotFound, setRentalNotFound] = useState(false);

  const [walletConnectURI, setWalletConnectURI] = useState<string>("");
  const [isConnecting, setIsConnecting] = useState(false);
  const [errorText, setErrorText] = useState("");
  const [connector, setConnector] = useState<WalletConnect | undefined>();
  const [wcClientData, setWcClientData] = useState<IWcClientData | null>(null);

  const [withdrawToken, setWithdrawToken] = useState("");
  const [withdrawAmountOrTokenId, setWithdrawAmountOrTokenId] = useState("");
  const [withdrawErrorText, setWithdrawErrorText] = useState("");
  const [withdrawTransaction, setWithdrawTransaction] = useState("");
  const [isWithdrawing, setIsWithdrawing] = useState(false);

  // find asset from store
  const asset = useSelector((state: RootState) =>
    selectAssetByAddress(state, {
      contractAddress: contractAddress || "123",
      tokenId: tokenId || "123",
    })
  );

  // load asset data from backend
  const { data: npResponse, isLoading: isAssetLoading } = useGetNftAssetQuery(
    {
      contractAddress: contractAddress || "123",
      tokenId: tokenId || "123",
    },
    { skip: !contractAddress || !tokenId }
  );

  useEffect(() => {
    if (provider && rentalWalletAddress) {
      setHasNFT(false);
      setConnected(WalletConnectStatus.NONE);

      const rentalWalletContract = new ethers.Contract(
        rentalWalletAddress,
        liqdRentalWallet,
        provider
      );
      const rentalVaultContract = new ethers.Contract(
        getLiqdRentalVaultAddress(defaultNetworkId).currentVersion,
        liqdRentalVault,
        provider
      );

      setRentalNotFound(false);
      rentalWalletContract["collection"]()
        .then((collection: string) => {
          setContractAddress(collection);
        })
        .catch(() => {
          setRentalNotFound(true);
        });
      rentalWalletContract["tokenId"]()
        .then((tokenId: string) => {
          setTokenId(tokenId);
        })
        .catch(() => {
          setRentalNotFound(true);
        });
      rentalWalletContract["owner"]()
        .then((owner: string) => {
          setOwner(owner);
        })
        .catch(() => {
          setRentalNotFound(true);
        });
      rentalWalletContract["rentalId"]()
        .then((rentalId: string) => {
          rentalVaultContract["rentals"](rentalId)
            .then((rental: { expireAt: number }) => {
              if (rental.expireAt < new Date().getTime() / 1000) {
                setIsRentalExpired(true);
              }
            })
            .catch(() => {
              setRentalNotFound(true);
            });
        })
        .catch(() => {
          setRentalNotFound(true);
        });
    }
  }, [provider, rentalWalletAddress]);

  useEffect(() => {
    if (provider && contractAddress && tokenId && rentalWalletAddress) {
      const nftContract = new ethers.Contract(contractAddress, ierc721Abi, provider);
      nftContract["ownerOf"](tokenId).then((nftOwner: string) => {
        setHasNFT(nftOwner?.toLowerCase() === rentalWalletAddress.toLocaleLowerCase());
      });
    }
  }, [provider, contractAddress, tokenId, rentalWalletAddress]);

  const handleWalletConnect = (event: { preventDefault: () => void }): void => {
    event.preventDefault();

    if (!provider || !address) {
      window.alert("Wallet not connected");
      return;
    }

    setIsConnecting(true);
    wcConnect(walletConnectURI);
  };

  const rejectWithMessage = (
    connector: WalletConnect,
    id: number | undefined,
    message: string
  ) => {
    connector.rejectRequest({ id, error: { message } });
  };

  const wcDisconnect = useCallback(async (): Promise<void> => {
    if (connector?.peerMeta) {
      connector?.killSession();
    }
    localStorage.removeItem(LOCAL_STORAGE_URI_KEY);
    setConnector(undefined);
    setWcClientData(null);
  }, [connector]);

  const wcConnect = useCallback(
    async (uri: string): Promise<void> => {
      if (!rentalWalletAddress || !provider) return;

      // eslint-disable-next-line node/no-unsupported-features/es-syntax, node/no-extraneous-import
      const { default: WalletConnect } = await import("@walletconnect/client");

      let wcConnector: WalletConnect;

      try {
        wcConnector = new WalletConnect({ uri });
      } catch (e) {
        setIsConnecting(false);
        setErrorText("Invalid QR code");
        return;
      }

      setConnector(wcConnector);
      setWcClientData(
        wcConnector.peerMeta
          ? {
              ...wcConnector.peerMeta,
              address: wcConnector.accounts[0]?.toLowerCase(),
            }
          : null
      );
      localStorage.setItem(LOCAL_STORAGE_URI_KEY, uri);

      //create session if not already connected
      if (!wcConnector.connected) {
        wcConnector.createSession();
      }

      wcConnector.on("session_request", (error, payload) => {
        if (error) {
          throw error;
        }

        if (!chainId) {
          return;
        }
        wcConnector.approveSession({
          accounts: [rentalWalletAddress],
          chainId: chainId,
        });

        setWcClientData({ ...payload.params[0].peerMeta, rentalWalletAddress });
      });

      wcConnector.on("call_request", async (error, payload) => {
        if (error) {
          throw error;
        }
        try {
          switch (payload.method) {
            case "eth_sendTransaction": {
              console.log("transaction request:", payload.params[0]);
              const signer = provider.getSigner();
              const lendingWalletContract = new ethers.Contract(
                rentalWalletAddress,
                liqdRentalWallet,
                signer
              );
              lendingWalletContract["invoke"](
                payload.params[0].to,
                payload.params[0].value || 0,
                payload.params[0].data
              )
                .then((tx: Transaction) => {
                  wcConnector?.approveRequest({ id: payload.id, result: tx.hash });
                  console.log("sent transaction:", payload, tx);
                })
                .catch((error: string) => {
                  console.log(error);
                  rejectWithMessage(wcConnector, payload.id, error);
                });
              break;
            }

            default: {
              rejectWithMessage(wcConnector, payload.id, "METHOD_NOT_SUPPORTED");
              break;
            }
          }
        } catch (err) {
          let message = "Unknown Error";
          if (err instanceof Error) message = err.message;
          rejectWithMessage(wcConnector, payload.id, message);
        }
      });

      wcConnector.on("disconnect", (error) => {
        if (error) {
          throw error;
        }
        wcDisconnect();
      });
    },
    [wcDisconnect, chainId, provider, rentalWalletAddress]
  );

  useEffect(() => {
    if (wcClientData) {
      setIsConnecting(false);
      setErrorText("");
    }
  }, [wcClientData]);

  const handleWithdraw = useCallback(async (): Promise<void> => {
    if (!rentalWalletAddress || !provider) return;

    setWithdrawTransaction("");
    setWithdrawErrorText("");
    setIsWithdrawing(true);

    const signer = provider.getSigner();
    const rentalWalletContract = new ethers.Contract(
      rentalWalletAddress,
      liqdRentalWallet,
      signer
    );
    const ABI = ["function transfer(address,uint256)"];
    const iface = new ethers.utils.Interface(ABI);
    try {
      const tx = await (
        await rentalWalletContract["invoke"](
          withdrawToken,
          0,
          iface.encodeFunctionData("transfer", [address, withdrawAmountOrTokenId])
        )
      ).wait();

      setIsWithdrawing(false);
      setWithdrawTransaction(tx.transactionHash);
    } catch (e) {
      setIsWithdrawing(false);
      setWithdrawErrorText(" Unable to withdraw, check it again");
    }
  }, [
    chainId,
    provider,
    rentalWalletAddress,
    address,
    withdrawToken,
    withdrawAmountOrTokenId,
  ]);

  if (!contractAddress || !tokenId || isAssetLoading) {
    return (
      <Container className={style["rentalWalletPageContainer"]}>
        <h1>Loading ...</h1>
      </Container>
    );
  }

  if (rentalNotFound) {
    return (
      <Container className={style["rentalWalletPageContainer"]}>
        <h1>Rental not found</h1>
      </Container>
    );
  }

  return (
    <Container className={style["rentalWalletPageContainer"]}>
      <h1>Rental overview</h1>
      <Box sx={{ mt: "1em" }} className={style["connectionStatus"]}>
        Status:
        <div
          className={
            connected === WalletConnectStatus.CONNECTED
              ? style["connected"]
              : style["disconnected"]
          }
        >
          <div className={style["connectionIcon"]}> </div>
          {connected === WalletConnectStatus.CONNECTED ? "Connected" : "Disconnected"}
        </div>
      </Box>
      {asset && (
        <Box
          sx={{
            mt: "1em",
            padding: "2em",
            borderRadius: "40px",
            filter: "drop-shadow(0px 20px 49.5px rgba(126,154,169,0.15 ))",
          }}
        >
          <Avatar
            sx={{
              width: "80px",
              height: "80px",
              marginRight: "10px",
            }}
            src={
              asset?.imageUrl ||
              asset?.gifUrl ||
              asset?.threeDUrl ||
              (themeType === "dark" ? previewNotAvailableDark : previewNotAvailableLight)
            }
          />
          <Box className={"flex fc"}>
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                color: "#384bff",
              }}
            >
              {asset?.collection.name}
              {asset?.collection?.verified === true && (
                <img
                  src={BlueChip}
                  style={{ width: "fit-content", marginLeft: "10px" }}
                  alt="blue-chip"
                />
              )}
            </Box>
            <Box sx={{ fontSize: "2em" }}>{asset?.name || ""}</Box>
          </Box>
        </Box>
      )}
      <Box sx={{ mt: "1em" }} className={style["rentalWalletAddress"]}>
        <input value={rentalWalletAddress} readOnly />
      </Box>
      {asset && (
        <Box sx={{ mt: "1em" }} className={"flex fc"}>
          {connected === WalletConnectStatus.CONNECTED && (
            <Box
              sx={{
                color: "#1b9385",
              }}
            >
              {isRentalExpired
                ? "The rental is expired and you have access to this wallet."
                : "You have access to this wallet."}
            </Box>
          )}
          {connected === WalletConnectStatus.DISCONNECTED && (
            <Box
              sx={{
                color: "#ff0005",
              }}
            >
              This address doesn't have access to the rental wallet.
            </Box>
          )}
          {connected === WalletConnectStatus.NONE && (
            <Button
              onClick={() => {
                setConnected(
                  owner?.toLowerCase() === address?.toLowerCase() || isRentalExpired
                    ? WalletConnectStatus.CONNECTED
                    : WalletConnectStatus.DISCONNECTED
                );
              }}
              variant="contained"
              disabled={connected !== WalletConnectStatus.NONE}
              sx={{ mt: "1em", background: "#374fff" }}
            >
              Verify wallet address
            </Button>
          )}
        </Box>
      )}
      {connected === WalletConnectStatus.CONNECTED && (
        <>
          <h2>Using DAPP</h2>
          <Box sx={{ mt: "1em" }} className={style["rentalWalletAddress"]}>
            <input
              value={walletConnectURI}
              placeholder="Paste QR code"
              onChange={(e: { target: { value: SetStateAction<string> } }) => {
                setWalletConnectURI(e.target.value);
                setErrorText("");
              }}
            ></input>
          </Box>
          {errorText && (
            <Box
              sx={{
                color: "#ff0005",
                mt: "1em",
              }}
            >
              {errorText}
            </Box>
          )}
          {!wcClientData && (
            <Box sx={{ mt: "1em" }} className={"flex fc"}>
              <Button
                onClick={handleWalletConnect}
                variant="contained"
                sx={{ mt: "1em", background: "#374fff" }}
                disabled={!walletConnectURI}
              >
                {isConnecting ? <CircularProgress size={16} sx={{ ml: 1 }} /> : "Connect"}
              </Button>
            </Box>
          )}
          {wcClientData && (
            <Box
              sx={{
                color: "#1b9385",
                mt: "1em",
              }}
            >
              Wallet connected to DAPP
            </Box>
          )}
          {wcClientData && (
            <Box sx={{ mt: "1em" }} className={"flex fc"}>
              <Button onClick={wcDisconnect} variant="contained" sx={{ mt: "1em" }}>
                Disconnect
              </Button>
            </Box>
          )}
          {address.toLowerCase() === owner.toLowerCase() && (
            <>
              <h2>Withdraw</h2>
              <Box sx={{ mt: "1em" }} className={style["rentalWalletAddress"]}>
                <input
                  value={withdrawToken}
                  placeholder="Paste token contract address"
                  onChange={(e: { target: { value: SetStateAction<string> } }) => {
                    setWithdrawToken(e.target.value);
                    setWithdrawErrorText("");
                    setWithdrawTransaction("");
                  }}
                ></input>
              </Box>
              <Box sx={{ mt: "1em" }} className={style["rentalWalletAddress"]}>
                <input
                  value={withdrawAmountOrTokenId}
                  placeholder="Paste amount or tokenID"
                  onChange={(e: { target: { value: SetStateAction<string> } }) => {
                    setWithdrawAmountOrTokenId(e.target.value);
                    setWithdrawErrorText("");
                    setWithdrawTransaction("");
                  }}
                ></input>
              </Box>
              {withdrawErrorText && (
                <Box
                  sx={{
                    color: "#ff0005",
                    mt: "1em",
                  }}
                >
                  {withdrawErrorText}
                </Box>
              )}
              {withdrawTransaction && (
                <Box
                  sx={{
                    mt: "1em",
                  }}
                >
                  Check withdraw transaction
                  <a
                    href={`https://goerli.etherscan.io/tx/${withdrawTransaction}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{ marginLeft: "5px" }}
                  >
                    here
                  </a>
                </Box>
              )}
              <Box sx={{ mt: "1em" }} className={"flex fc"}>
                <Button
                  onClick={handleWithdraw}
                  variant="contained"
                  sx={{ mt: "1em", background: "#374fff" }}
                  disabled={!withdrawToken || !withdrawAmountOrTokenId || isWithdrawing}
                >
                  {isWithdrawing ? <CircularProgress /> : "Withdraw"}
                </Button>
              </Box>
            </>
          )}
        </>
      )}
    </Container>
  );
};

export default RentalWalletPage;
