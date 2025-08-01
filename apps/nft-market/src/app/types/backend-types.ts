import { NftPortAsset } from "../api/nftport";
import { OpenseaAsset } from "./opensea-types";
import { erc20Currency } from "../helpers/erc20Currency";
import { BigNumber } from "ethers";

// request types
export type CreateListingRequest = {
  asset: Asset | string;
  status: ListingStatus;
} & IncludesTerms;

// response types
export type LoginResponse = User;

export type AllAssetsResponse = {
  data: Asset[];
  count: number;
};

export type CreateAssetResponse = {
  asset: Asset;
};

export type AllListingsResponse = {
  data: Listing[];
  count: number;
};

export type AllRentalRequestsResponse = {
  data: RentalRequest[];
  count: number;
};

export type AllRentalsResponse = {
  data: Rental[];
  count: number;
};

export type AllCOffersResponse = {
  data: COffer[];
  count: number;
};

export type CreateListingResponse = {
  borrower: User;
  asset: Asset;
  status: ListingStatus;
} & IncludesTerms;

export type AffiliateFee = {
  id: string;
  affiliate: string;
  currency: string;
  fee: string;
  updatedAt: string;
  price: number;
  icon: string;
  tokenName: string;
  tokenSymbol: string;
  decimals: number;
};

export type AffiliateData = {
  referralCode?: string;
  referredAddresses?: {
    user: string;
    affiliate: string;
  }[];
  affiliateFees?: AffiliateFee[];
  proofs?: string[][];
  isBonus?: boolean;
  totalAmounts?: {
    token: erc20Currency;
    amount: BigNumber;
  }[];
};

export type AffiliateFeeResponse = {
  affiliateFees: AffiliateFee[];
  proofs: string[][];
};

export type SaveAffiliateResponse = {
  data: {
    user: string;
    affiliate: string;
  };
  success: boolean;
};

// data models
export enum AssetStatus {
  New = "NEW", // Not on backend yet
  Ready = "READY", // on backend, unlisted, unlocked
  Listed = "LISTED",
  Locked = "LOCKED",
  InRent = "INRENT",
  TRANSFERRED = "TRANSFERRED",
  Rentable = "RENTABLE", // Not on backend yet
}

export enum CollectibleMediaType {
  Image = "IMAGE",
  Video = "VIDEO",
  Gif = "GIF",
  ThreeD = "THREE_D",
  Html = "HTML",
  Audio = "AUDIO",
}

export enum AssetChain {
  eth,
  sol,
}

export type Person = {
  id?: string;
  referralId?: string;
  address: string;
  name?: string;
  email?: string;
  description?: string;
  profileImageUrl?: string;
} & StandardBackendObject;

export type Owner = {
  id?: string;
  address: string;
  name?: string;
  email?: string;
  description?: string;
  profileImageUrl?: string;
} & StandardBackendObject;

export type User = Person;

export enum TermsType {
  STANDARD = "STANDARD",
  OFFER_REQUEST = "OFFER_REQUEST",
}

export type Terms = {
  id?: string;
  usdPrice?: number;
  amount: number;
  apr: number;
  duration: number;
  expirationAt: string;
  signature: string;
  currencyAddress: string;
  type: TermsType;
} & StandardBackendObject;

export enum ListingStatus {
  Pending = "PENDING",
  Listed = "LISTED",
  Completed = "COMPLETED",
  Cancelled = "CANCELLED",
}

export type IncludesTerms = {
  term: Terms;
};

export type Listing = {
  id?: string;
  borrower: User;
  asset: Asset;
  status: ListingStatus;
  loan?: Loan;
  cacheExpire?: number;
  offers?: Offer[];
} & StandardBackendObject &
  IncludesTerms;

export enum AssetType {
  ERC721 = "ERC721",
  ERC777 = "ERC777",
  ERC1155 = "ERC1155",
  CryptoPunk = "CRYPTO_PUNK",
  Other = "OTHER",
}

export enum RentalRequestType {
  TokenRequestByBorrower = "TOKEN_REQUEST_BY_BORROWER",
  TokenRequestByLender = "TOKEN_REQUEST_BY_LENDER",
  CollectionRequestByBorrower = "COLLECTION_REQUEST_BY_BORROWER",
}

export enum RentalStatus {
  Inrent = "INRENT",
  Expired = "EXPIRED",
}

export type RentalRequest = {
  id: string;
  lender: User;
  borrower: User;
  collection: string;
  tokenId: string;
  nftType: AssetType;
  type: RentalRequestType;
  payCurrency: string;
  payAmount: string;
  payAmountUSD: string;
  rentalDuration: number;
  expireAt: string;
  rentalCreatedAt: string;
  borrowerSignature: string;
  lenderSignature: string;
  asset?: Asset;
} & StandardBackendObject;

export interface CreateRentalRequest {
  id?: string;
  lender?: User;
  borrower?: User;
  collection: string;
  tokenId: string;
  nftType: AssetType;
  type: RentalRequestType;
  payCurrency: string;
  payAmount: string;
  rentalDuration: number;
  expireAt: string;
  rentalCreatedAt: string;
  borrowerSignature: string;
  lenderSignature: string;
}

export type Rental = {
  id: string;
  borrower: User;
  lender: User;
  request: RentalRequest;
  collection: string;
  tokenId: string;
  status: RentalStatus;
  contractRentalId: string;
  rentalWallet: string;
  expireAt: string;
} & StandardBackendObject;

export type COffer = {
  id: string;
  lender: User;
  collection: string;
  term: Terms;
  nftType: AssetType;
} & StandardBackendObject;

export interface CreateCOffer {
  id?: string;
  lender: User;
  collection: string;
  term: Terms;
  nftType: AssetType;
}

export type Chain = "eth" | "sol";

export enum NftPriceProvider {
  Nabu = "NABU",
  Upshot = "UPSHOT",
  NftBank = "NFT_BANK",
}

export type BackendAsset = {
  status: AssetStatus;
  cacheExpire?: number;
  openseaLoaded?: number;
  hasPermission?: boolean;
  id?: string;
  tokenId: string;
  openseaId?: string;
  name: Nullable<string>;
  description: Nullable<string>;
  mediaType: CollectibleMediaType;
  frameUrl: Nullable<string>;
  imageUrl: Nullable<string>;
  gifUrl: Nullable<string>;
  videoUrl: Nullable<string>;
  threeDUrl: Nullable<string>;
  fileUrl?: Nullable<string>;
  magicUrl?: Nullable<string>;
  contentType?: Nullable<string>;
  contentLength?: number;
  thumbUrl: string;
  isOwned: boolean;
  owner: Owner;
  dateCreated: Nullable<string>;
  dateLastTransferred: Nullable<string>;
  externalLink: Nullable<string>;
  permaLink: Nullable<string>;
  assetContractAddress: string;
  chain: Chain;
  wallet: string;
  usable: boolean;
} & StandardBackendObject;

export type Asset = BackendAsset & {
  collection: BackendCollection;
  osData?: OpenseaAsset;
  npData?: NftPortAsset;
};

export type BackendCollection = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  contractAddress: string;
  verified?: boolean;
  assetListings: Listing[];
  openListingCount: number;
  closeListingCount: number;
  openLoanCount: number;
  closeLoanCount: number;
} & StandardBackendObject;

export type Nullable<T> = T | null;

export type StandardAssetLookupParams = {
  tokenId: string;
  contractAddress: string;
};

export enum NotificationStatus {
  Read = "READ",
  Unread = "UNREAD",
}

export enum NotificationContext {
  NewLoan = "NEW_LOAN",
  Repayment = "REPAYMENT",
  Liquidation = "LIQUIDATION",
  NewOffer = "NEW_OFFER",
  OfferAccepted = "OFFER_ACCEPTED",
  OfferUpdated = "OFFER_UPDATED",
  OfferRemoved = "OFFER_REMOVED",
  OfferRejected = "OFFER_REJECTED",
  OfferCancelled = "OFFER_CANCELLED",
  ListingCancelled = "LISTING_CANCELLED",
  UpdateRentalTerms = "UPDATE_RENTAL_TERMS",
  CancelRentalTerms = "CANCEL_RENTAL_TERMS",
  NewRentalOffer = "NEW_RENTAL_OFFER",
  UpdateRentalOffer = "UPDATE_RENTAL_OFFER",
  RentalOfferRejected = "NEW_RENTAL_OFFER_REJECTED",
  RentalOfferCancelled = "NEW_RENTAL_OFFER_CANCELLED",
  RentalOfferAccepted = "NEW_RENTAL_OFFER_ACCEPTED",
  NewRental = "NEW_RENTAL",
  RentalExpired = "RENTAL_EXPIRED",
  RentalClaimed = "RENTAL_CLAIMED",
  COfferAccepted = "COFFER_ACCEPTED",
  COfferUpdated = "COFFER_UPDATED",
  COfferRemoved = "COFFER_REMOVED",
}

export enum Importance {
  High = "HIGH",
  Medium = "MEDIUM",
  Low = "LOW",
}

export type AllNotificationsResponse = {
  data: Notification[];
  count: number;
};

export type AllUsersResponse = {
  data: Person[];
  count: number;
};

export enum UserType {
  Lender = "LENDER",
  Borrower = "BORROWER",
}

export type Notification = {
  id?: string;
  user: User;
  importance?: Importance;
  contextId: string;
  subContextId: string | null;
  status?: NotificationStatus;
  userType?: UserType;
  context: NotificationContext;
  coffer?: COffer;
  notifyTime: number;
} & StandardBackendObject;

export type ApiResponse = {
  success: boolean;
  message: string;
};

export type EditNotificationRequest = {
  id: string;
  importance: Importance;
  message: string;
  status: NotificationStatus;
};

export enum BackendLoadingStatus {
  idle = "idle",
  loading = "loading",
  succeeded = "succeeded",
  failed = "failed",
}

export enum LoanStatus {
  Active = "ACTIVE",
  Default = "DEFAULT",
  Complete = "COMPLETE",
}

export type Loan = {
  id?: string;
  lender: Person;
  borrower: Person;
  assetListing: Listing;
  term: Terms;
  coffer?: COffer;
  status: LoanStatus;
  contractLoanId?: number;
  currencyPrice?: number;
  amountDue?: number;
  offerId?: string;
  lendingContractAddress?: string;
} & StandardBackendObject;

export type Updatable = {
  updatedAt?: string;
};

export type Deletable = {
  deletedAt?: string;
};

export type Creatable = {
  createdAt?: string;
};

export type StandardBackendObject = Updatable & Creatable & Deletable;

export enum OfferStatus {
  Accepted = "ACCEPTED",
  Pending = "PENDING",
  Cancelled = "CANCELLED",
  Complete = "COMPLETE",
  Expired = "EXPIRED",
  Ready = "READY",
  Rejected = "REJECTED",
}

export type Offer = {
  id?: string;
  lender: User;
  assetListing: Listing;
  status: OfferStatus;
} & StandardBackendObject &
  IncludesTerms;

export type Collection = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  contractAddress: string;
  openListingCount: number;
  closeListingCount: number;
  openLoanCount: number;
  closeLoanCount: number;
  supply: number;
  floorPrice: number;
  bestOffer: number;
  bestOfferUSD: number;
  bestOfferCurrency: string;
  verified?: boolean;
} & StandardBackendObject;

export type BackendCollectionQuery = {
  contractAddress?: string;
  slug: string;
  keyword: string;
  sortQuery: string;
  verified?: boolean;
} & BackendStandardQuery;

export type BackendStandardQuery = {
  skip: number;
  take: number;
  sortQuery?: string;
};

export type FrontendAssetFilterQuery = Omit<Partial<Asset>, "status"> & {
  openseaIds?: string[];
  status?: AssetStatus | "All";
};

export type BackendAssetQueryParams = {
  status?: AssetStatus;
  contractAddresses?: string;
  tokenIds?: string;
  mediaType?: CollectibleMediaType;
} & BackendStandardQuery;

export type BackendLoanQueryParams = {
  assetId?: string;
  contractAddress?: string;
  tokenId?: string;
  assetListingId?: string;
  lenderAddress?: string;
  borrowerAddress?: string;
  walletAddress?: string;
  status?: LoanStatus;
} & BackendStandardQuery;

export type BackendMyLoanQueryParams = {
  address: string;
  asLender?: boolean;
  isActive?: boolean;
} & BackendStandardQuery;

export type BackendOfferQueryParams = {
  assetId: string;
  assetListingId: string;
  lenderAddress: string;
  borrowerAddress: string;
  status: OfferStatus;
} & BackendStandardQuery;

export type BackendRentalRequestQueryParams = {
  type?: RentalRequestType;
  contractAddresses?: string;
  tokenIds?: string;
  lender?: string;
  borrower?: string;
  payCurrencies?: string;
  minDuration?: number;
  maxDuration?: number;
  minPrice?: number;
  maxPrice?: number;
} & BackendStandardQuery;

export type BackendRentalQueryParams = {
  status?: RentalStatus;
  contractAddresses?: string;
  tokenIds?: string;
  lender?: string;
  borrower?: string;
  payCurrencies?: string;
  minDuration?: number;
  maxDuration?: number;
} & BackendStandardQuery;

export type BackendCOfferQueryParams = {
  contractAddresses?: string;
  lender?: string;
  payCurrencies?: string;
  isActive?: boolean;
} & BackendStandardQuery;

export type BackendNotificationQueryParams = {
  status?: NotificationStatus;
  context?: NotificationContext;
  userAddress?: string;
} & BackendStandardQuery;

export type BackendMyNotificationQueryParams = {
  isRead?: boolean;
  address?: string;
} & BackendStandardQuery;

export type PlatformWalletInfo = {
  totalBorrowed: number;
  totalLent: number;
  loansRepaid: number;
  loansDefaulted: number;
  loansBorrowed: number;
  loansGiven: number;
};
export type BlogPostDTO = {
  id?: string;
  date: string;
  blogTitle: string;
  isFeatured: boolean;
  blogAsset?: string;
  blogCategory?: string;
  content: string;
  image?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  getInTouch?: string;
};

export type NftPrice = {
  id: string;
  chain: Chain;
  collection: string;
  tokenId: string;
  priceProvider: NftPriceProvider;
  priceInEth: string;
  priceInUsd: string;
  originalProviderResponse: string;
};

export type BackendNftAssetsQueryParams = {
  walletAddress: string;
  limit: number;
  contractAddress?: string;
  continuation?: string;
};

export type BackendNftAssetsQueryResponse = {
  continuation: string;
  count: number;
  assets: Asset[];
};

export type SendReport = {
  subject: string;
  text: string;
  to: string;
};

export type UpdateLoanStatusRequest = { loanId: number; lendingContractAddress: string };
export type UpdateLoanStatusResponse = { loanId: string };

export type InstantLiquidityPool = {
  id: string;
  pid: string;
  name: string;
  collection: string;
  currency: string;
  apr: number;
  duration: number;
  fee: number;
  floorPrice: BigNumber;
} & StandardBackendObject;

export type InstantDeposit = {
  id: string;
  pid: string;
  user: string;
  amount: BigNumber;
  time: Date;
} & StandardBackendObject;

export type InstantWithdraw = {
  id: string;
  pid: string;
  user: string;
  amount: BigNumber;
  time: Date;
} & StandardBackendObject;

export type InstantBorrow = {
  id: string;
  borrowId: string;
  pid: string;
  user: string;
  amount: BigNumber;
  tokenId: number;
  usdblending: string;
  time: Date;
} & StandardBackendObject;

export type BorrowDeposit = {
  user: string;
  amount: BigNumber;
};

export type InstantRepay = {
  id: string;
  pid: string;
  loanId: number;
  usdblending: string;
  time: Date;
} & StandardBackendObject;

export type InstantLoan = {
  nftAddress: string;
  borrower: string;
  lender: string;
  currency: string;
  status: number;
  nftTokenId: number;
  startTime: number;
  endTime: number;
  loanAmount: BigNumber;
  amountDue: BigNumber;
  nftTokenToken: number;
};

export type PaginatedResponse<T> = {
  data: T | T[];
  count: number;
  continuation?: string;
};

export type NftCollection = {
  name: string;
  slug: string;
  imageUrl: string;
  contractAddress: string;
  numNftsOwned: 105;
};

export type GetNftCollectionsQueryParams = {
  walletAddress: string;
  limit?: number;
  continuation?: string;
};

export type GetNftCollectionsResponse = {
  data: NftCollection[];
  count: number;
  continuation: string;
};

export type CreateRequestOffersListingRequest = {
  contractAddress: string;
  tokenId: string;
};
