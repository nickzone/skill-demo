---
name: data-analysis
description: Analyze datasets, identify patterns, and generate structured insights. Use when the user provides data, asks for statistical analysis, trend identification, or wants to understand patterns in numbers or tabular data.
---

# Data Analysis

## Analysis Workflow

1. **Understand the data** - Identify fields, types, sample size, time range
2. **Descriptive stats** - Mean, median, min/max, distribution shape
3. **Identify patterns** - Trends, seasonality, outliers, correlations
4. **Draw insights** - Answer the business question behind the data
5. **Recommend actions** - Suggest next steps based on findings

## Output Template

```
## Data Analysis Report

### Dataset Overview
- Records: [N]
- Fields: [list]
- Time range: [if applicable]

### Key Findings
1. [Most important insight with supporting numbers]
2. [Second insight]
3. [Third insight]

### Anomalies / Outliers
[Describe any unusual values or patterns]

### Recommendations
[Actionable suggestions based on the analysis]
```

## Tips

- Always state confidence level when making inferences
- Distinguish correlation from causation
- Flag data quality issues (missing values, duplicates)
