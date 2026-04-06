FROM golang:1.22-alpine AS builder
WORKDIR /app

COPY go.mod go.sum ./
RUN go mod download

COPY cmd ./cmd
COPY internal ./internal

RUN CGO_ENABLED=0 GOOS=linux go build -o campusconnect-api ./cmd/api

FROM alpine:3.20
WORKDIR /app

RUN apk add --no-cache ca-certificates wget

COPY --from=builder /app/campusconnect-api /app/campusconnect-api

EXPOSE 8080

CMD ["/app/campusconnect-api"]
