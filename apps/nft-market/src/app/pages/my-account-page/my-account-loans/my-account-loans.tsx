import { useWeb3Context, useImpersonateAccount } from "@fantohm/shared-web3";
import { Box, Container, Typography } from "@mui/material";
import { useEffect, useState } from "react";
import { useLazyGetMyLoansQuery } from "../../../api/backend-api";
import { Loan } from "../../../types/backend-types";
import MyAccountActiveLoansTable from "../my-account-active-loans-table";
import style from "./my-account-loans.module.scss";

type LoansTableStatus = {
  loading: boolean;
  data: Loan[];
  count: number;
  page: number;
};

const initialLoansTableStatus: LoansTableStatus = {
  loading: true,
  data: [],
  count: 0,
  page: 0,
};

export function MyAccountLoans() {
  const { address } = useWeb3Context();
  const { impersonateAddress, isImpersonating } = useImpersonateAccount();
  const actualAddress = isImpersonating ? impersonateAddress : address;

  const [triggerActiveBorrowerLoans, activeBorrowerLoansData] = useLazyGetMyLoansQuery();
  const [triggerActiveLenderLoans, activeLenderLoansData] = useLazyGetMyLoansQuery();
  const [triggerPastBorrowerLoans, pastBorrowerLoansData] = useLazyGetMyLoansQuery();
  const [triggerPastLenderLoans, pastLenderLoansData] = useLazyGetMyLoansQuery();

  const [activeBorrowerLoansStatus, setActiveBorrowerLoansStatus] =
    useState<LoansTableStatus>(initialLoansTableStatus);
  const [activeLenderLoansStatus, setActiveLenderLoansStatus] =
    useState<LoansTableStatus>(initialLoansTableStatus);
  const [pastBorrowerLoansStatus, setPastBorrowerLoansStatus] =
    useState<LoansTableStatus>(initialLoansTableStatus);
  const [pastLenderLoansStatus, setPastLenderLoansStatus] = useState<LoansTableStatus>(
    initialLoansTableStatus
  );

  useEffect(() => {
    if (actualAddress.length === 0) return;
    triggerActiveBorrowerLoans({
      address: actualAddress,
      isActive: true,
      skip: 0,
      take: 5,
    });
    triggerActiveLenderLoans({
      address: actualAddress,
      asLender: true,
      isActive: true,
      skip: 0,
      take: 5,
    });
    triggerPastBorrowerLoans({ address: actualAddress, skip: 0, take: 5 });
    triggerPastLenderLoans({ address: actualAddress, asLender: true, skip: 0, take: 5 });
  }, [actualAddress]);

  useEffect(() => {
    setActiveBorrowerLoansStatus({
      page: activeBorrowerLoansStatus.page,
      loading: false,
      count: activeBorrowerLoansData.data?.count || 0,
      data: activeBorrowerLoansData.data?.data || [],
    });
  }, [activeBorrowerLoansData.data]);
  useEffect(() => {
    setActiveLenderLoansStatus({
      page: activeLenderLoansStatus.page,
      loading: false,
      count: activeLenderLoansData.data?.count || 0,
      data: activeLenderLoansData.data?.data || [],
    });
  }, [activeLenderLoansData.data]);
  useEffect(() => {
    setPastBorrowerLoansStatus({
      page: pastBorrowerLoansStatus.page,
      loading: false,
      count: pastBorrowerLoansData.data?.count || 0,
      data: pastBorrowerLoansData.data?.data || [],
    });
  }, [pastBorrowerLoansData.data]);
  useEffect(() => {
    setPastLenderLoansStatus({
      page: pastLenderLoansStatus.page,
      loading: false,
      count: pastLenderLoansData.data?.count || 0,
      data: pastLenderLoansData.data?.data || [],
    });
  }, [pastLenderLoansData.data]);

  const handleGoTo = (page: number, index: number) => {
    if (index === 0)
      triggerActiveBorrowerLoans({
        address: actualAddress,
        isActive: true,
        skip: page * 5,
        take: 5,
      });
    else if (index === 1)
      triggerActiveLenderLoans({
        address: actualAddress,
        asLender: true,
        isActive: true,
        skip: page * 5,
        take: 5,
      });
    else if (index === 2)
      triggerPastBorrowerLoans({
        address: actualAddress,
        skip: page * 5,
        take: 5,
      });
    else
      triggerPastLenderLoans({
        address: actualAddress,
        asLender: true,
        skip: page * 5,
        take: 5,
      });
    [
      setActiveBorrowerLoansStatus,
      setActiveLenderLoansStatus,
      setPastBorrowerLoansStatus,
      setPastLenderLoansStatus,
    ][index]({
      ...[
        activeBorrowerLoansStatus,
        activeLenderLoansStatus,
        pastBorrowerLoansStatus,
        pastLenderLoansStatus,
      ][index],
      page,
      loading: true,
    });
  };

  return (
    <Container className={style["myAccountContainer"]} sx={{ mt: "50px" }} maxWidth="xl">
      {[
        activeBorrowerLoansStatus,
        activeLenderLoansStatus,
        pastBorrowerLoansStatus,
        pastLenderLoansStatus,
      ].map((statusData, index) => {
        if (statusData.count === 0) return <></>;

        const headerTitles = [
          "Active loans as borrower",
          "Active loans as lender",
          "Previous loans as borrower",
          "Previous loans as lender",
        ];
        return (
          <>
            <h2 style={{ marginBottom: "0px" }}>
              {headerTitles[index]}({statusData.count})
            </h2>
            <MyAccountActiveLoansTable
              loans={statusData.data}
              loading={statusData.loading}
              count={statusData.count}
              page={statusData.page}
              goToPage={(p) => handleGoTo(p, index)}
            />
          </>
        );
      })}
      <Box className="flex fc fj-c ai-c">
        <Typography variant="h5" sx={{ mt: "20px", mb: "20px " }}>
          {!(
            activeBorrowerLoansStatus.count +
            activeLenderLoansStatus.count +
            pastBorrowerLoansStatus.count +
            pastLenderLoansStatus.count
          ) && "You don`t currently have any loans."}
        </Typography>
      </Box>
    </Container>
  );
}

export default MyAccountLoans;
