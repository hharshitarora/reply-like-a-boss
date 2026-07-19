terraform {
  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "~> 0.11"
    }
  }
}

provider "vercel" {
  # api_token can be set via VERCEL_API_TOKEN env var
}
