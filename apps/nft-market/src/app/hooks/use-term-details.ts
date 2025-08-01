import { useEffect, useState } from "react";
import { Terms } from "../types/backend-types";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../store";
import { selectCurrencyByAddress } from "../store/selectors/currency-selectors";
import { Erc20Currency } from "../helpers/erc20Currency";
import { desiredNetworkId } from "../constants/network";
import { loadPlatformFee } from "@fantohm/shared-web3";

export type TermDetails = {
  principal: number;
  interestAmount: number;
  repaymentTotal: number;
  estRepaymentDate: Date;
  platformFee: number;
  currencyPrice?: number;
  currency: Erc20Currency;
};

const initialTermDetails: TermDetails = {
  principal: 0,
  interestAmount: 0,
  repaymentTotal: 0,
  estRepaymentDate: new Date(),
  platformFee: 0,
  currencyPrice: 0,
  currency: {} as Erc20Currency,
};

export const useTermDetails = (term: Terms | undefined): TermDetails => {
  const dispatch: AppDispatch = useDispatch();
  const [termDetails, setTermDetails] = useState<TermDetails>(initialTermDetails);
  const currency = useSelector((state: RootState) =>
    selectCurrencyByAddress(state, term?.currencyAddress || "")
  );
  const { platformFees } = useSelector((state: RootState) => state.wallet);

  useEffect(() => {
    if (!currency) return;
    if (typeof platformFees[currency.currentAddress] === "undefined") {
      dispatch(
        loadPlatformFee({
          networkId: desiredNetworkId,
          address: "",
          currencyAddress: currency.currentAddress,
        })
      );
    }
  }, [currency, platformFees]);

  // calculate repayment totals
  useEffect(() => {
    if (term?.amount && term?.duration && term?.apr) {
      const wholePercent = (term.duration / 365) * term.apr;
      const realPercent = wholePercent / 100;
      const interestAmount = term.amount * realPercent;
      const currencyPrice = currency?.lastPrice ?? 1;
      const repaymentTotal = interestAmount + term.amount;
      const estRepaymentDate = new Date(Date.now() + term.duration * 86400 * 1000);
      const platformFee = (platformFees[currency?.currentAddress] * term.amount) / 10000;
      const principal = term.amount - platformFee;

      setTermDetails({
        principal,
        interestAmount,
        repaymentTotal,
        estRepaymentDate,
        platformFee,
        currencyPrice,
        currency,
      });
    }
  }, [term, platformFees]);

  return termDetails;
};
