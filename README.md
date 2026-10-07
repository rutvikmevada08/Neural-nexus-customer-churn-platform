# Neural Nexus — Customer Churn Prediction & Retention Platform

> **Predict. Explain. Retain.**

Neural Nexus is an **AI-powered Customer Churn Prediction and Retention Platform** designed to help businesses identify customers who are likely to churn, understand the factors behind each prediction, and take data-driven retention actions.

The platform combines **Machine Learning, Deep Learning, Explainable AI, Customer Segmentation, Generative AI, and a modern CRM dashboard** into a single end-to-end solution.

---

## Overview

Customer churn is a major challenge for subscription-based and telecom businesses. Traditional CRM systems often provide customer information but do not explain **which customers are at risk, why they are likely to leave, or what action should be taken next**.

Neural Nexus addresses this problem by providing:

- Churn probability prediction
- Customer risk classification
- Customer segmentation
- Global and individual-level model explanations
- Retention insights
- AI-generated personalized retention emails
- Interactive CRM dashboard
- API-based prediction and customer management

The goal is to transform raw customer data into **actionable retention intelligence**.

---

## Key Features

### 1. Customer Churn Prediction

The platform uses machine learning models to estimate the probability that a customer will churn.

The final prediction pipeline uses **XGBoost** as the primary production model because of its strong predictive performance on the project dataset and its suitability for structured/tabular customer data.

The dashboard can display:

- Churn probability
- Risk level
- Prediction result
- Customer information
- Important contributing factors

---

### 2. Deep Learning

A **PyTorch-based Multi-Layer Perceptron (MLP)** was implemented as a deep learning approach for customer churn prediction.

The MLP provides an additional modeling approach and allows comparison between traditional machine learning and neural-network-based prediction.

---

### 3. Explainable AI

Neural Nexus uses **SHAP (SHapley Additive exPlanations)** to make model predictions easier to understand.

The explainability module provides:

- Global feature importance
- Customer-level explanations
- Positive and negative contributors
- Feature impact on individual predictions

This helps business users understand **why a particular customer has a high churn probability** instead of treating the model as a black box.

---

### 4. Customer Segmentation

Customers can be grouped according to their behavioral and financial characteristics using **K-Means clustering**.

Segmentation helps identify different customer groups and enables businesses to design more targeted retention strategies.

Example segments may include:

- High-value customers
- High-risk customers
- Low-engagement customers
- Price-sensitive customers
- Loyal customers

---

### 5. AI-Powered Retention Strategies

The platform goes beyond simply predicting churn.

Based on customer information, churn risk, and model insights, the system can generate **personalized retention recommendations and communication**.

Generative AI can be used to create customer-specific retention emails instead of relying on a single generic message.

---

### 6. CRM Dashboard

Neural Nexus provides a modern CRM interface where business users can:

- View customer records
- Search and filter customers
- Check churn probability
- Identify high-risk customers
- View prediction explanations
- Analyze customer segments
- Access retention insights
- Generate personalized retention communication

---

## System Architecture

```text
                    Customer Data
                         │
                         ▼
              ┌─────────────────────┐
              │ Data Preprocessing   │
              │ Cleaning & Encoding  │
              │ Feature Engineering  │
              └──────────┬──────────┘
                         │
                         ▼
              ┌─────────────────────┐
              │   Model Pipeline    │
              └──────────┬──────────┘
                         │
             ┌───────────┼───────────┐
             ▼           ▼           ▼
         XGBoost       PyTorch      K-Means
         Churn ML        MLP       Segmentation
             │           │           │
             └───────────┼───────────┘
                         ▼
                  Prediction Layer
                         │
                         ▼
                  ┌──────────────┐
                  │     SHAP     │
                  │ Explainable  │
                  │      AI      │
                  └──────┬───────┘
                         │
                         ▼
                ┌─────────────────┐
                │ FastAPI Backend │
                └────────┬────────┘
                         │
                         ▼
                ┌─────────────────┐
                │ React CRM       │
                │ Dashboard       │
                └────────┬────────┘
                         │
                         ▼
                Retention Insights
                         │
                         ▼
                  Generative AI
                         │
                         ▼
             Personalized Retention
                   Communication
```

---

## Machine Learning Pipeline

The project follows an end-to-end machine learning workflow:

```text
Raw Dataset
     ↓
Data Understanding
     ↓
Data Cleaning
     ↓
Missing Value Handling
     ↓
Duplicate Handling
     ↓
Outlier Handling
     ↓
Categorical Encoding
     ↓
Feature Engineering
     ↓
Feature Scaling / Normalization
     ↓
Train-Test Split
     ↓
Class Imbalance Handling
     ↓
Model Training
     ↓
Model Comparison
     ↓
Final Model Selection
     ↓
Prediction
     ↓
SHAP Explanation
     ↓
CRM Integration
```

---

## Models

Several approaches were explored during development.

### Machine Learning

- Logistic Regression
- XGBoost

### Deep Learning

- Multi-Layer Perceptron (MLP)
- PyTorch

### Unsupervised Learning

- K-Means Clustering

### Explainable AI

- SHAP

After model evaluation and comparison, **XGBoost was selected as the primary churn prediction model for the dashboard**, based on its overall performance and suitability for the production prediction pipeline.

The MLP and other models remain valuable for experimentation, comparison, and understanding different modeling approaches.

---

## Dataset

The project uses a customer churn dataset containing customer demographic, service, usage, billing, and behavioral information.

### Dataset Information

| Property | Details |
|---|---|
| Dataset | Neural Nexus Customer Churn Dataset |
| Records | ~300,000+ customer records |
| Features | 67 |
| Target | Churn |
| Problem Type | Binary Classification |
| Primary Model | XGBoost |
| Deep Learning Model | PyTorch MLP |
| Segmentation | K-Means |
| Explainability | SHAP |

> **Note:** The dataset used in the final project is a synthesized customer-churn dataset prepared for the Neural Nexus project.

---

## Technology Stack

### Frontend

- React
- Vite
- JavaScript
- HTML
- CSS

### Backend

- FastAPI
- Python
- REST APIs
- SQLite / PostgreSQL depending on deployment configuration

### Machine Learning

- Python
- Pandas
- NumPy
- Scikit-learn
- XGBoost

### Deep Learning

- PyTorch

### Explainable AI

- SHAP

### Generative AI

- LLM-based retention message generation

### Development Tools

- Git
- GitHub
- VS Code

---

## Project Structure

```text
Neural-Nexus/
│
├── Data_Cleaning_EDA/
│   ├── notebooks/
│   ├── scripts/
│   └── processed_data/
│
├── ML/
│   ├── models/
│   ├── notebooks/
│   └── preprocessing/
│
├── Deep_Learning/
│   ├── notebooks/
│   ├── models/
│   └── training/
│
├── Explainable_AI/
│   ├── config.py
│   ├── model_loader.py
│   ├── helpers.py
│   └── exceptions.py
│
├── Frontend_BackEnd/
│   ├── frontend/
│   └── backend/
│
├── README.md
└── requirements.txt
```

> The exact directory structure may vary between development branches.

---

## Dashboard Workflow

A typical user workflow is:

```text
Login
  ↓
CRM Dashboard
  ↓
Select Customer
  ↓
View Customer Profile
  ↓
Run / View Churn Prediction
  ↓
Churn Probability
  ↓
Risk Classification
  ↓
SHAP Explanation
  ↓
Identify Main Churn Drivers
  ↓
Generate Retention Strategy
  ↓
Generate Personalized Email
```

---

## Why XGBoost?

XGBoost was selected as the primary production model after comparing the implemented models.

The decision was based on:

- Strong predictive performance
- Excellent performance on structured/tabular data
- Ability to capture nonlinear relationships
- Robustness with mixed customer features
- Good compatibility with SHAP-based explanations
- Efficient inference for dashboard usage
- Practical suitability for a production-style churn prediction system

The objective was not simply to choose the most complex model, but to select the model that provided the **best balance of predictive performance, explainability, and practical deployment**.

---

## Explainability

One of the core objectives of Neural Nexus is to make churn predictions understandable.

For example:

```text
Customer
   │
   ▼
Churn Probability: 82%
   │
   ▼
High Risk
   │
   ▼
SHAP Explanation
   │
   ├── High Monthly Charges
   ├── Short Tenure
   ├── Low Service Engagement
   └── Contract Type
   │
   ▼
Retention Recommendation
```

This allows businesses to move from:

> **"This customer may churn."**

to:

> **"This customer is likely to churn because of these specific factors, so this retention action can be considered."**

---

## Business Impact

Neural Nexus is designed to help businesses:

- Identify high-risk customers early
- Prioritize retention efforts
- Understand customer behavior
- Reduce unnecessary retention costs
- Personalize customer communication
- Make data-driven CRM decisions
- Improve customer retention strategies

---

## Project Goals

The project focuses on combining multiple AI technologies into one practical business application:

| Component | Purpose |
|---|---|
| Machine Learning | Predict customer churn |
| Deep Learning | Explore neural-network-based prediction |
| K-Means | Segment customers |
| SHAP | Explain model predictions |
| Generative AI | Create personalized retention communication |
| FastAPI | Provide backend APIs |
| React | Provide CRM interface |
| Database | Store and manage customer information |

---

## Development Status

### Completed / Implemented

- [x] Dataset preprocessing
- [x] Exploratory Data Analysis
- [x] Feature engineering
- [x] Machine learning models
- [x] XGBoost churn prediction
- [x] Deep learning MLP
- [x] Customer segmentation
- [x] SHAP explainability
- [x] FastAPI backend
- [x] React CRM dashboard
- [x] Prediction API
- [x] Customer management
- [x] Retention insights
- [x] LLM integration
- [x] Testing
- [x] Deployment preparation

---

## Future Improvements

Potential future improvements include:

- Real-time customer behavior tracking
- Automated retention campaign management
- Model monitoring and drift detection
- Advanced customer lifetime value prediction
- Automated A/B testing of retention strategies
- More advanced segmentation techniques
- Real-time analytics
- Integration with production CRM systems

---

## Team Neural Nexus

| Member | Role |
|---|---|
| **Rutvik Mevada** | Team Leader, Deep Learning & Explainable AI |
| **Shreyansh** | Machine Learning & Feature Engineering |
| **Divya** | Customer Segmentation |
| **Khushvant** | Full Stack Development, LLM & CRM |

**Mentor:** Malvika Singh

**Institution:** Parul University

---

## Project Vision

Neural Nexus aims to bridge the gap between **machine learning predictions and real-world business decisions**.

Instead of stopping at a churn probability, the platform answers three important questions:

### 1. Who is likely to churn?
**Churn Prediction**

### 2. Why are they likely to churn?
**Explainable AI**

### 3. What should the business do next?
**Retention Intelligence + Generative AI**

This makes Neural Nexus more than a machine learning model — it is an **end-to-end AI-powered customer retention platform**.

---

## Team Neural Nexus

**Predict. Explain. Retain.**