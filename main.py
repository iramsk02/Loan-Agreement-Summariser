from fastapi import FastAPI, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from langchain_groq import ChatGroq
import os
from dotenv import load_dotenv
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.messages import HumanMessage,SystemMessage
import requests
from base64 import b64encode

# Load environment variables (for API keys later)
load_dotenv()

app = FastAPI(
    title="Mifos Loan Summarizer",
    description="An MVP tool to simplify microfinance loan terms using LLMs."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 1. THE DATA MODEL (Simplified for MVP)
class LoanSummaryRequest(BaseModel):
    raw_agreement_text: str = Field(..., min_length=50) 

@app.get("/")
def home():
    return {
        "status": "Online",
        "message": "Welcome to the Mifos Loan Summarizer MVP API"
    }

@app.get("/mifos/templates")
async def get_mifos_templates():
    """
    Fetches available loan document templates from Mifos X.
    """
    url = f"{os.getenv('MIFOS_BASE_URL')}/templates?entity=loan"
    
    # Mifos uses Basic Auth and a Tenant ID header
    auth_string = f"{os.getenv('MIFOS_USERNAME')}:{os.getenv('MIFOS_PASSWORD')}"
    encoded_auth = b64encode(auth_string.encode()).decode()
    
    headers = {
        "Fineract-Platform-TenantId": os.getenv("MIFOS_TENANT_ID"),
        "Authorization": f"Basic {encoded_auth}",
        "Content-Type": "application/json"
    }

    try:
        response = requests.get(url, headers=headers)
        print(response)
        response.raise_for_status()
        return response.json()
    except Exception as e:
        # If Mifos is down, we'll return a helpful mock list for your dev work
        return [
            {"id": 1, "name": "Standard Group Loan Template"},
            {"id": 2, "name": "Individual Business Loan Terms"},
            {"id": 3, "name": "Agri-Credit Agreement v2"}
        ]

@app.post("/summarize")
async def summarize(request: LoanSummaryRequest):
    """
    Endpoint that takes raw loan data and returns a simplified version.
    """
    # with open("prompt.txt","r") as f:
    #     prompt_template = f.read()
    
    model = ChatGroq(
        model="llama-3.1-8b-instant",
        groq_api_key=os.getenv("GROQ_API_KEY")
    )

    prompt_template = """
    You are a helpful assistant that simplifies complex legal documents into plain language.

    Task: Read the following loan agreement text and provide a clear, concise summary.

    Rules:
    1. Explain the key terms in simple English.
    2. Highlight the interest rate, loan amount, and repayment schedule.
    3. Mention any significant penalties or conditions.
    4. Keep the tone neutral and professional.

    Loan Agreement Text:
    {{raw_agreement_text}}
    """

    # Inject the text into the template
    prompt = prompt_template.replace("{{raw_agreement_text}}", request.raw_agreement_text)
    
    response = model.invoke(
        [   
            SystemMessage(content=prompt),
            HumanMessage(content="Please provide the simplified summary of the agreement above.")
        ]
    )
    
    return {
        "status": "success",
        "response": response.content
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", port=8000, reload=True)
