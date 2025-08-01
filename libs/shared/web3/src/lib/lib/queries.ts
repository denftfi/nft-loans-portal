import { gql } from "@apollo/client/core";

export const INSTANT_LIQUIDITY_POOLS_QUERY = gql`
  query {
    poolCreateds(first: 1000) {
      id
      pid
      name
      collection
      currency
      apr
      duration
      fee
      floorPrice
    }
  }
`;

export const INSTANT_LIQUIDITY_POOL_QUERY = gql`
  query ($pid: String!) {
    poolCreateds(where: { pid: $pid }) {
      id
      pid
      name
      collection
      currency
      apr
      duration
      fee
      floorPrice
    }
  }
`;

export const INSTANT_LIQUIDITY_DEPOSITS_QUERY = gql`
  query ($pid: String!) {
    depositeds(where: { pid: $pid }) {
      id
      pid
      user
      amount
      timestamp
    }
  }
`;

export const INSTANT_LIQUIDITY_WITHDRAWS_QUERY = gql`
  query ($pid: String!) {
    withdrawns(where: { pid: $pid }) {
      id
      pid
      user
      amount
      timestamp
    }
  }
`;

export const INSTANT_LIQUIDITY_BORROWS_QUERY = gql`
  query ($pid: String!) {
    borroweds(where: { pid: $pid }) {
      id
      _usdblending
      borrowId
      pid
      user
      amount
      tokenId
      timestamp
    }
  }
`;

export const INSTANT_LIQUIDITY_REPAYS_QUERY = gql`
  query ($pid: String!) {
    repaids(where: { pid: $pid }) {
      id
      _usdblending
      loanId
      timestamp
      pid
    }
  }
`;
