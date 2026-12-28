# Standalone Terraform config for the global Personal Data Store S3 bucket.
# Apply this once per AWS account from this directory (separate from terraform/
# so it does not collide across dev/test/prod workspaces or get deleted by destroy.sh).

terraform {
  required_version = ">= 1.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  # Uses AWS CLI configuration (aws configure)
}

data "aws_caller_identity" "current" {}

locals {
  personal_data_dir = "${path.module}/../backend/data"
  personal_data_files = toset([
    "facts.json",
    "linkedin.pdf",
    "style.txt",
    "summary.txt",
  ])

  content_types = {
    json = "application/json"
    pdf  = "application/pdf"
    txt  = "text/plain; charset=utf-8"
  }
}

resource "aws_s3_bucket" "personal_data_store" {
  bucket = "twin-personal-data-store-${data.aws_caller_identity.current.account_id}"

  lifecycle {
    prevent_destroy = true
  }

  tags = {
    Name        = "Personal Data Store"
    Environment = "global"
    ManagedBy   = "terraform"
  }
}

resource "aws_s3_bucket_versioning" "personal_data_store" {
  bucket = aws_s3_bucket.personal_data_store.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "personal_data_store" {
  bucket = aws_s3_bucket.personal_data_store.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "personal_data_store" {
  bucket = aws_s3_bucket.personal_data_store.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_ownership_controls" "personal_data_store" {
  bucket = aws_s3_bucket.personal_data_store.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_policy" "personal_data_store" {
  bucket = aws_s3_bucket.personal_data_store.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "DenyInsecureTransport"
        Effect    = "Deny"
        Principal = "*"
        Action    = "s3:*"
        Resource = [
          aws_s3_bucket.personal_data_store.arn,
          "${aws_s3_bucket.personal_data_store.arn}/*"
        ]
        Condition = {
          Bool = {
            "aws:SecureTransport" = "false"
          }
        }
      }
    ]
  })

  depends_on = [aws_s3_bucket_public_access_block.personal_data_store]
}

resource "aws_s3_object" "personal_data" {
  for_each = local.personal_data_files

  bucket = aws_s3_bucket.personal_data_store.id
  key    = "data/${each.value}"
  source = "${local.personal_data_dir}/${each.value}"
  etag   = filemd5("${local.personal_data_dir}/${each.value}")
  content_type = lookup(
    local.content_types,
    lower(element(split(".", each.value), length(split(".", each.value)) - 1)),
    "application/octet-stream"
  )

  tags = {
    Name        = "Personal Data File"
    Environment = "global"
    ManagedBy   = "terraform"
  }
}

output "personal_data_store_bucket_name" {
  value = aws_s3_bucket.personal_data_store.id
}

output "personal_data_store_bucket_arn" {
  value = aws_s3_bucket.personal_data_store.arn
}

output "uploaded_personal_data_files" {
  value = sort(keys(aws_s3_object.personal_data))
}
