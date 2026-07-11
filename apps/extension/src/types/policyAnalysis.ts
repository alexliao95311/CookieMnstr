export type PolicyFieldValue = 'true' | 'false' | 'unclear' | 'not_mentioned'
export type PolicyFieldConfidence = 'low' | 'medium' | 'high'

export interface PolicyFieldClaim {
  value: PolicyFieldValue
  evidence: string
  confidence: PolicyFieldConfidence
}

export interface DataCollectedClaims {
  accountInformation: PolicyFieldClaim
  paymentInformation: PolicyFieldClaim
  preciseLocation: PolicyFieldClaim
  approximateLocation: PolicyFieldClaim
  contacts: PolicyFieldClaim
  browsingActivity: PolicyFieldClaim
  deviceIdentifiers: PolicyFieldClaim
  biometricInformation: PolicyFieldClaim
  userContent: PolicyFieldClaim
}

export interface DataUsageClaims {
  serviceOperation: PolicyFieldClaim
  personalization: PolicyFieldClaim
  analytics: PolicyFieldClaim
  advertising: PolicyFieldClaim
  fraudPrevention: PolicyFieldClaim
  aiOrModelTraining: PolicyFieldClaim
}

export interface DataSharingClaims {
  serviceProviders: PolicyFieldClaim
  advertisers: PolicyFieldClaim
  affiliates: PolicyFieldClaim
  governmentOrLegalRequests: PolicyFieldClaim
  saleOfData: PolicyFieldClaim
}

export interface UserRightsClaims {
  access: PolicyFieldClaim
  correction: PolicyFieldClaim
  deletion: PolicyFieldClaim
  portability: PolicyFieldClaim
  optOutOfSaleOrSharing: PolicyFieldClaim
}

export interface OtherPolicyClaims {
  retentionPeriodClarity: PolicyFieldClaim
  childrenOrMinors: PolicyFieldClaim
  internationalTransfers: PolicyFieldClaim
  policyChangeNotice: PolicyFieldClaim
}

export interface StructuredPolicyAnalysis {
  dataCollected: DataCollectedClaims
  dataUsage: DataUsageClaims
  dataSharing: DataSharingClaims
  userRights: UserRightsClaims
  other: OtherPolicyClaims
}

export interface PolicyAnalyzeResponse {
  policyUrl: string
  characterCount: number
  contentHash: string
  changed: boolean
  textPreview: string
  structuredAnalysis: StructuredPolicyAnalysis
  analysisCached: boolean
}
