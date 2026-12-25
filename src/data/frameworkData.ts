import rawFrameworkData from './dct_risk_framework_data.json';
import type { DctRiskFrameworkData } from '../types/riskFramework';

export const frameworkData = rawFrameworkData as unknown as DctRiskFrameworkData;
