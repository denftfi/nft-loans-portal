export type GraphInstantLiquidityPoolResponse = {
  id: string;
  pid: string;
  name: string;
  currency: string;
  collection: string;
  apr: number;
  duration: number;
  fee: number;
  floorPrice: string;
};

export type GraphInstantLiquidityPoolDataResponse = {
  data: {
    poolCreateds: GraphInstantLiquidityPoolResponse[];
  };
};

export type GraphInstantLiquidityDepositResponse = {
  id: string;
  pid: string;
  user: string;
  amount: string;
  timestamp: number;
};

export type GraphInstantLiquidityDepositDataResponse = {
  data: {
    depositeds: GraphInstantLiquidityDepositResponse[];
  };
};

export type GraphInstantLiquidityWithdrawResponse = {
  id: string;
  pid: string;
  user: string;
  amount: string;
  timestamp: number;
};

export type GraphInstantLiquidityWithdrawDataResponse = {
  data: {
    withdrawns: GraphInstantLiquidityWithdrawResponse[];
  };
};

export type GraphInstantLiquidityBorrowResponse = {
  id: string;
  pid: string;
  borrowId: string;
  user: string;
  amount: string;
  tokenId: string;
  _usdblending: string;
  timestamp: number;
};

export type GraphInstantLiquidityBorrowDataResponse = {
  data: {
    borroweds: GraphInstantLiquidityBorrowResponse[];
  };
};

export type GraphInstantLiquidityRepayResponse = {
  id: string;
  pid: string;
  loanId: number;
  _usdblending: string;
  timestamp: number;
};

export type GraphInstantLiquidityRepayDataResponse = {
  data: {
    repaids: GraphInstantLiquidityRepayResponse[];
  };
};
