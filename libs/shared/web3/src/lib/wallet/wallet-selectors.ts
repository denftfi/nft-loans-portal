import { createSelector } from "@reduxjs/toolkit";
import { BigNumber } from "ethers";
import { getLendingAddressConfig } from "../helpers/liqd-lending-address";
import { defaultNetworkId } from "../networks";
import { WalletState } from "./wallet-slice";

export type RootState = { wallet: WalletState };

export const selectErc20Balances = (state: RootState) => state.wallet.erc20Balance;
const selectErc20Allowances = (state: RootState) => state.wallet.erc20Allowance;

const selectErc20Allowance = (
  state: RootState,
  {
    walletAddress,
    erc20TokenAddress,
    contractAddress = getLendingAddressConfig(defaultNetworkId).currentVersion,
  }: { walletAddress: string; erc20TokenAddress: string; contractAddress?: string }
) => ({
  walletAddress,
  erc20TokenAddress,
  contractAddress,
});
export const selectErc20AllowanceByAddress = createSelector(
  selectErc20Allowances,
  selectErc20Allowance,
  (erc20Allowance, { walletAddress, erc20TokenAddress, contractAddress }): BigNumber =>
    erc20Allowance[
      `${walletAddress.toLowerCase()}:::${erc20TokenAddress?.toLowerCase()}:::${contractAddress?.toLowerCase()}`
    ]
);

export type AllowanceType = {
  [key: string]: BigNumber;
};

const selectErc20AllowancesArray = (
  state: RootState,
  {
    walletAddress,
    erc20TokenAddresses,
    contractAddress = getLendingAddressConfig(defaultNetworkId).currentVersion,
  }: { walletAddress: string; erc20TokenAddresses: string[]; contractAddress?: string }
) => ({
  walletAddress,
  erc20TokenAddresses,
  contractAddress,
});
export const selectErc20AllowanceByAddresses = createSelector(
  selectErc20Allowances,
  selectErc20AllowancesArray,
  (
    erc20Allowance,
    { walletAddress, erc20TokenAddresses, contractAddress }
  ): AllowanceType => {
    const result: AllowanceType = {};
    erc20TokenAddresses.forEach((x) => {
      result[x] =
        erc20Allowance[
          `${walletAddress.toLowerCase()}:::${x.toLowerCase()}:::${contractAddress.toLowerCase()}`
        ];
    });
    return result;
  }
);

const selectErc20Balance = (
  state: RootState,
  { walletAddress, currencyAddress }: { walletAddress: string; currencyAddress: string }
) => ({
  walletAddress,
  currencyAddress,
});
export const selectErc20BalanceByAddress = createSelector(
  selectErc20Balances,
  selectErc20Balance,
  (balances, { walletAddress, currencyAddress }): BigNumber =>
    balances[`${walletAddress.toLowerCase()}:::${currencyAddress?.toLowerCase()}`]
);
