import { createAsyncThunk } from "@reduxjs/toolkit";
import { Contract } from "ethers";
import {
  clearPendingTxn,
  IInstantLiquidityAddLiquidityAsyncThunk,
  IInstantLiquidityRemoveLiquidityAsyncThunk,
  getInstantLiquidityAddress,
  instantLiquidityAbi,
} from "@fantohm/shared-web3";
import { addAlert } from "./app-slice";

export const addLiquidity = createAsyncThunk(
  "instantLiquidity/addLiquidity",
  async (
    { pid, amount, networkId, provider }: IInstantLiquidityAddLiquidityAsyncThunk,
    { dispatch }
  ) => {
    const signer = provider.getSigner();
    const contract = new Contract(
      getInstantLiquidityAddress(networkId),
      instantLiquidityAbi,
      signer
    );

    let depositTx;
    try {
      depositTx = await contract["deposit"](pid, amount);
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

export const removeLiquidity = createAsyncThunk(
  "instantLiquidity/removeLiquidity",
  async (
    { pid, amount, networkId, provider }: IInstantLiquidityRemoveLiquidityAsyncThunk,
    { dispatch }
  ) => {
    const signer = provider.getSigner();
    const contract = new Contract(
      getInstantLiquidityAddress(networkId),
      instantLiquidityAbi,
      signer
    );

    let withdrawTx;
    try {
      withdrawTx = await contract["withdraw"](pid, amount);
      await withdrawTx.wait();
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
      if (withdrawTx) {
        dispatch(addAlert({ message: "Remove liquidity successful.", severity: "info" }));
        dispatch(clearPendingTxn(withdrawTx.hash));
      }
    }
  }
);
