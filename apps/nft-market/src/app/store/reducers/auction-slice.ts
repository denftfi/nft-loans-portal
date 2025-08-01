import { createAsyncThunk } from "@reduxjs/toolkit";
import { Contract } from "ethers";
import {
  clearPendingTxn,
  IInstantLiquidityBidAsyncThunk,
  getAuctionAddress,
  auctionAbi,
} from "@fantohm/shared-web3";
import { addAlert } from "./app-slice";

export const bid = createAsyncThunk(
  "auction/bid",
  async (
    { id, amount, networkId, provider }: IInstantLiquidityBidAsyncThunk,
    { dispatch }
  ) => {
    const signer = provider.getSigner();
    const contract = new Contract(getAuctionAddress(networkId), auctionAbi, signer);

    let depositTx;
    try {
      depositTx = await contract["bid"](id, amount);
      await depositTx.wait();
    } catch (e: any) {
      if (e.error === undefined) {
        let message;
        if (e.message === "Internal JSON-RPC error.") {
          message = e.data.message;
        } else {
          message = e.message;
        }
        if (typeof message === "string") {
          dispatch(addAlert({ message: message, severity: "error" }));
        }
      } else {
        dispatch(addAlert({ message: e.error.message as string, severity: "error" }));
      }
      return;
    } finally {
      if (depositTx) {
        dispatch(addAlert({ message: "Add liquidity successful.", severity: "info" }));
        dispatch(clearPendingTxn(depositTx.hash));
      }
    }
  }
);
