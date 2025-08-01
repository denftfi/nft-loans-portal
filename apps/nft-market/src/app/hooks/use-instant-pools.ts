import { JsonRpcProvider } from "@ethersproject/providers";
import {
  INSTANT_LIQUIDITY_POOLS_QUERY,
  INSTANT_LIQUIDITY_POOL_QUERY,
  INSTANT_LIQUIDITY_DEPOSITS_QUERY,
  INSTANT_LIQUIDITY_WITHDRAWS_QUERY,
  INSTANT_LIQUIDITY_BORROWS_QUERY,
  INSTANT_LIQUIDITY_REPAYS_QUERY,
  getInstantLiquidityAddress,
  instantLiquidityAbi,
  apolloQuery,
  COLLECTION_OFFER_GRAPH_URL,
  usdbLendingAbi,
} from "@fantohm/shared-web3";
import { BigNumber, Contract } from "ethers";
import { useEffect, useState } from "react";
import { desiredNetworkId } from "../constants/network";
import {
  InstantLiquidityPool,
  InstantDeposit,
  InstantWithdraw,
  InstantBorrow,
  InstantRepay,
  BorrowDeposit,
  InstantLoan,
} from "../types/backend-types";
import {
  GraphInstantLiquidityDepositDataResponse,
  GraphInstantLiquidityWithdrawDataResponse,
  GraphInstantLiquidityBorrowDataResponse,
  GraphInstantLiquidityRepayDataResponse,
  GraphInstantLiquidityPoolDataResponse,
} from "../types/graph-types";

export const useInstantPools = (pid = "") => {
  const [data, setData] = useState<InstantLiquidityPool[]>([]);
  const [tick, setTick] = useState(0);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    const interval = setInterval(async () => setTick((prev) => prev + 1), 10000);
    return () => clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    const fetch = () => {
      apolloQuery(
        COLLECTION_OFFER_GRAPH_URL,
        pid.length > 0 ? INSTANT_LIQUIDITY_POOL_QUERY : INSTANT_LIQUIDITY_POOLS_QUERY,
        { pid }
      ).then((data) => {
        setLoading(false);
        if (!data) return;
        setData(
          (data as GraphInstantLiquidityPoolDataResponse).data.poolCreateds.map((x) => ({
            id: x.id,
            pid: x.pid,
            name: x.name,
            currency: x.currency,
            collection: x.collection,
            apr: x.apr,
            duration: x.duration,
            fee: x.fee,
            floorPrice: BigNumber.from(x.floorPrice),
          }))
        );
      });
    };

    fetch();
  }, [tick]);

  return { pools: data, isLoading };
};

export const useInstantDeposits = (pid: string) => {
  const [data, setData] = useState<InstantDeposit[]>([]);
  const [tick, setTick] = useState(0);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    const interval = setInterval(async () => setTick((prev) => prev + 1), 10000);
    return () => clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    const fetch = () => {
      apolloQuery(COLLECTION_OFFER_GRAPH_URL, INSTANT_LIQUIDITY_DEPOSITS_QUERY, {
        pid,
      }).then((data) => {
        setLoading(false);
        if (!data) return;
        setData(
          (data as GraphInstantLiquidityDepositDataResponse).data.depositeds.map((x) => ({
            id: x.id,
            pid: x.pid,
            user: x.user,
            amount: BigNumber.from(x.amount),
            time: new Date(x.timestamp * 1000),
          }))
        );
      });
    };

    fetch();
  }, [tick]);

  return { deposits: data, isLoading };
};

export const useInstantWithdraws = (pid: string) => {
  const [data, setData] = useState<InstantWithdraw[]>([]);
  const [tick, setTick] = useState(0);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    const interval = setInterval(async () => setTick((prev) => prev + 1), 10000);
    return () => clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    const fetch = () => {
      apolloQuery(COLLECTION_OFFER_GRAPH_URL, INSTANT_LIQUIDITY_WITHDRAWS_QUERY, {
        pid,
      }).then((data) => {
        setLoading(false);
        if (!data) return;
        setData(
          (data as GraphInstantLiquidityWithdrawDataResponse).data.withdrawns.map(
            (x) => ({
              id: x.id,
              pid: x.pid,
              user: x.user,
              amount: BigNumber.from(x.amount),
              time: new Date(x.timestamp * 1000),
            })
          )
        );
      });
    };

    fetch();
  }, [tick]);

  return { withdraws: data, isLoading };
};

export const useInstantBorrows = (pid: string, provider: JsonRpcProvider | null) => {
  const [data, setData] = useState<InstantBorrow[]>([]);
  const [bDeposits, setDeposits] = useState<BorrowDeposit[]>([]);
  const [tick, setTick] = useState(0);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    const interval = setInterval(async () => setTick((prev) => prev + 1), 10000);
    return () => clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    const fetch = () => {
      apolloQuery(COLLECTION_OFFER_GRAPH_URL, INSTANT_LIQUIDITY_BORROWS_QUERY, {
        pid,
      }).then((data) => {
        setLoading(false);
        if (!data) return;
        setData(
          (data as GraphInstantLiquidityBorrowDataResponse).data.borroweds.map((x) => ({
            id: x.id,
            pid: x.pid,
            borrowId: x.borrowId,
            user: x.user,
            amount: BigNumber.from(x.amount),
            tokenId: parseInt(x.tokenId),
            usdblending: x._usdblending,
            time: new Date(x.timestamp * 1000),
          }))
        );
      });
    };

    fetch();
  }, [tick]);

  useEffect(() => {
    if (!provider) return;

    const instantLiquidityContract = new Contract(
      getInstantLiquidityAddress(desiredNetworkId),
      instantLiquidityAbi,
      provider
    );
    Promise.all(
      data.map((x) => instantLiquidityContract["getBorrowDeposits"](x.borrowId))
    ).then((result) => {
      const deposits = result.reduce((x, y) => {
        x.push(...y);
        return x;
      }, []);
      setDeposits(deposits);
    });
  }, [data, provider]);

  return { borrows: data, bDeposits, isLoading };
};

export const useInstantRepays = (pid: string, provider: JsonRpcProvider | null) => {
  const [data, setData] = useState<InstantRepay[]>([]);
  const [loans, setLoans] = useState<InstantLoan[]>([]);
  const [tick, setTick] = useState(0);
  const [isLoading, setLoading] = useState(true);

  useEffect(() => {
    const interval = setInterval(async () => setTick((prev) => prev + 1), 10000);
    return () => clearInterval(interval);
  }, [tick]);

  useEffect(() => {
    const fetch = () => {
      apolloQuery(COLLECTION_OFFER_GRAPH_URL, INSTANT_LIQUIDITY_REPAYS_QUERY, {
        pid,
      }).then((data) => {
        setLoading(false);
        if (!data) return;
        setData(
          (data as GraphInstantLiquidityRepayDataResponse).data.repaids.map((x) => ({
            id: x.id,
            pid: x.pid,
            loanId: x.loanId,
            usdblending: x._usdblending,
            time: new Date(x.timestamp * 1000),
          }))
        );
      });
    };

    fetch();
  }, [tick]);

  useEffect(() => {
    if (!provider) return;

    Promise.all(
      data.map((x) =>
        new Contract(x.usdblending, usdbLendingAbi, provider)["loans"](x.loanId)
      )
    ).then((result) => setLoans(result.sort((x, y) => y.endTime - x.endTime)));
  }, [data, provider]);

  return { repays: data, loans, isLoading };
};
