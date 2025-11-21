# Kubernetes Setup Guide - Lab 2 Part 5
## Complete Kubernetes Deployment

---

## Overview

All services have been configured for Kubernetes deployment. The entire microservices stack can be deployed to any Kubernetes cluster (Minikube, EKS, GKE, AKS).

### What's Included:

✅ **ConfigMaps:** Environment configuration for all services
✅ **Secrets:** Secure storage for sensitive data (session secrets, API keys)
✅ **StatefulSets:** MongoDB, Kafka, Zookeeper with persistent storage
✅ **Deployments:** 5 microservices with replicas and auto-scaling ready
✅ **Services:** Networking for internal and external access
✅ **PersistentVolumes:** Data persistence across pod restarts

---

## Architecture

```
┌────────────────────────────────────────────────────────────┐
│                    Kubernetes Cluster                       │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                  ConfigMaps & Secrets                 │  │
│  │  - mongodb-config    - app-secrets                    │  │
│  │  - kafka-config      - services-config                │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │              StatefulSets (Persistent)                │  │
│  │                                                        │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐           │  │
│  │  │ MongoDB  │  │Zookeeper │  │  Kafka   │           │  │
│  │  │  (1 Pod) │  │ (1 Pod)  │  │ (1 Pod)  │           │  │
│  │  └────┬─────┘  └────┬─────┘  └────┬─────┘           │  │
│  │       │             │              │                  │  │
│  │    [PVC 5Gi]    [PVC 1Gi]    [PVC 3Gi]              │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │               Deployments (Replicated)                │  │
│  │                                                        │  │
│  │  ┌───────────┐  ┌───────────┐  ┌───────────┐        │  │
│  │  │ Traveler  │  │   Owner   │  │ Property  │        │  │
│  │  │ (2 Pods)  │  │ (2 Pods)  │  │ (2 Pods)  │        │  │
│  │  └───────────┘  └───────────┘  └───────────┘        │  │
│  │                                                        │  │
│  │  ┌───────────┐  ┌───────────┐                        │  │
│  │  │  Booking  │  │ AI Agent  │                        │  │
│  │  │ (2 Pods)  │  │ (1 Pod)   │                        │  │
│  │  └───────────┘  └───────────┘                        │  │
│  └──────────────────────────────────────────────────────┘  │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │                    Services                            │  │
│  │                                                        │  │
│  │  NodePort Services (External Access):                 │  │
│  │  - traveler-service:30001                             │  │
│  │  - owner-service:30002                                │  │
│  │  - property-service:30003                             │  │
│  │  - booking-service:30004                              │  │
│  │  - ai-agent-service:30000                             │  │
│  │                                                        │  │
│  │  ClusterIP Services (Internal):                       │  │
│  │  - mongodb-service:27017                              │  │
│  │  - kafka-service:9092                                 │  │
│  │  - zookeeper-service:2181                             │  │
│  └──────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────┘
```

---

## Prerequisites

### Required Tools:

1. **Docker Desktop** - For building images
   ```bash
   docker --version
   ```

2. **kubectl** - Kubernetes CLI
   ```bash
   kubectl version --client
   ```

3. **Minikube** (for local testing) or cloud provider CLI
   ```bash
   minikube version
   ```

### Install kubectl:

**Windows:**
```powershell
# Using Chocolatey
choco install kubernetes-cli

# Or download from https://kubernetes.io/docs/tasks/tools/install-kubectl-windows/
```

**Mac:**
```bash
brew install kubectl
```

**Linux:**
```bash
curl -LO "https://dl.k8s.io/release/$(curl -L -s https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
sudo install -o root -g root -m 0755 kubectl /usr/local/bin/kubectl
```

### Install Minikube:

**Windows:**
```powershell
choco install minikube
```

**Mac:**
```bash
brew install minikube
```

**Linux:**
```bash
curl -LO https://storage.googleapis.com/minikube/releases/latest/minikube-linux-amd64
sudo install minikube-linux-amd64 /usr/local/bin/minikube
```

---

## Quick Start (Minikube)

### Step 1: Start Minikube

```bash
# Start Minikube with enough resources
minikube start --cpus=4 --memory=8192 --driver=docker

# Verify cluster is running
kubectl cluster-info
```

### Step 2: Build Docker Images

Build images inside Minikube's Docker daemon:

```bash
# Point Docker CLI to Minikube's Docker daemon
eval $(minikube docker-env)

# Build all service images
cd services

# Traveler Service
docker build -t airbnb-traveler-service:latest -f traveler-service/Dockerfile .

# Owner Service
docker build -t airbnb-owner-service:latest -f owner-service/Dockerfile .

# Property Service
docker build -t airbnb-property-service:latest -f property-service/Dockerfile .

# Booking Service
docker build -t airbnb-booking-service:latest -f booking-service/Dockerfile .

# AI Agent Service
docker build -t airbnb-ai-agent-service:latest -f ai-agent-service/Dockerfile .
```

**Windows PowerShell:**
```powershell
# Point Docker to Minikube
minikube docker-env | Invoke-Expression

# Build images (same commands as above)
```

### Step 3: Create Secrets

**IMPORTANT:** Update secrets with your actual values!

```bash
# Create secret with your actual values
kubectl create secret generic app-secrets \
  --from-literal=SESSION_SECRET=your-super-secret-session-key-here \
  --from-literal=OPENAI_API_KEY=your-openai-api-key-here

# Verify secret created
kubectl get secrets
```

### Step 4: Deploy ConfigMaps

```bash
kubectl apply -f k8s/configmaps/
```

Expected output:
```
configmap/mongodb-config created
configmap/kafka-config created
configmap/services-config created
```

### Step 5: Deploy Volumes

```bash
kubectl apply -f k8s/volumes/
```

Expected output:
```
persistentvolumeclaim/mongodb-pvc created
persistentvolumeclaim/kafka-pvc created
persistentvolumeclaim/zookeeper-data-pvc created
persistentvolumeclaim/zookeeper-logs-pvc created
persistentvolumeclaim/owner-uploads-pvc created
```

### Step 6: Deploy StatefulSets (Database & Kafka)

```bash
# Deploy in order: MongoDB, Zookeeper, then Kafka
kubectl apply -f k8s/statefulsets/mongodb-statefulset.yaml
kubectl apply -f k8s/services/mongodb-service.yaml

# Wait for MongoDB to be ready
kubectl wait --for=condition=ready pod -l app=mongodb --timeout=120s

kubectl apply -f k8s/statefulsets/zookeeper-statefulset.yaml
kubectl apply -f k8s/services/zookeeper-service.yaml

# Wait for Zookeeper
kubectl wait --for=condition=ready pod -l app=zookeeper --timeout=120s

kubectl apply -f k8s/statefulsets/kafka-statefulset.yaml
kubectl apply -f k8s/services/kafka-service.yaml

# Wait for Kafka
kubectl wait --for=condition=ready pod -l app=kafka --timeout=180s
```

### Step 7: Deploy Microservices

```bash
# Deploy all microservices
kubectl apply -f k8s/deployments/

# Deploy their services
kubectl apply -f k8s/services/traveler-service.yaml
kubectl apply -f k8s/services/owner-service.yaml
kubectl apply -f k8s/services/property-service.yaml
kubectl apply -f k8s/services/booking-service.yaml
kubectl apply -f k8s/services/ai-agent-service.yaml

# Wait for all deployments to be ready
kubectl wait --for=condition=available deployment --all --timeout=180s
```

### Step 8: Verify Deployment

```bash
# Check all pods
kubectl get pods

# Check all services
kubectl get services

# Check all deployments
kubectl get deployments

# Check all statefulsets
kubectl get statefulsets
```

Expected output:
```
NAME                               READY   STATUS    RESTARTS   AGE
mongodb-0                          1/1     Running   0          3m
zookeeper-0                        1/1     Running   0          2m
kafka-0                            1/1     Running   0          1m
traveler-service-xxxxxxxxx-xxxxx   1/1     Running   0          30s
traveler-service-xxxxxxxxx-xxxxx   1/1     Running   0          30s
owner-service-xxxxxxxxx-xxxxx      1/1     Running   0          30s
owner-service-xxxxxxxxx-xxxxx      1/1     Running   0          30s
property-service-xxxxxxxxx-xxxxx   1/1     Running   0          30s
property-service-xxxxxxxxx-xxxxx   1/1     Running   0          30s
booking-service-xxxxxxxxx-xxxxx    1/1     Running   0          30s
booking-service-xxxxxxxxx-xxxxx    1/1     Running   0          30s
ai-agent-service-xxxxxxxxx-xxxxx   1/1     Running   0          30s
```

### Step 9: Access Services

```bash
# Get Minikube IP
minikube ip

# Access services:
# Traveler Service:  http://<minikube-ip>:30001
# Owner Service:     http://<minikube-ip>:30002
# Property Service:  http://<minikube-ip>:30003
# Booking Service:   http://<minikube-ip>:30004
# AI Agent Service:  http://<minikube-ip>:30000

# Or use minikube service command
minikube service traveler-service
minikube service owner-service
```

---

## File Structure

```
k8s/
├── configmaps/
│   ├── mongodb-config.yaml      # MongoDB environment variables
│   ├── kafka-config.yaml        # Kafka & Zookeeper config
│   └── services-config.yaml     # Service ports and NODE_ENV
│
├── secrets/
│   ├── app-secrets.yaml         # Encrypted secrets (SESSION_SECRET, OPENAI_API_KEY)
│   └── README.md                # Secret management guide
│
├── volumes/
│   ├── mongodb-pvc.yaml         # MongoDB persistent storage (5Gi)
│   ├── kafka-pvc.yaml           # Kafka persistent storage (3Gi)
│   ├── zookeeper-pvc.yaml       # Zookeeper storage (1Gi data + 1Gi logs)
│   └── owner-uploads-pvc.yaml   # Owner service uploads (2Gi)
│
├── statefulsets/
│   ├── mongodb-statefulset.yaml # MongoDB StatefulSet (1 replica)
│   ├── kafka-statefulset.yaml   # Kafka StatefulSet (1 replica)
│   └── zookeeper-statefulset.yaml # Zookeeper StatefulSet (1 replica)
│
├── deployments/
│   ├── traveler-deployment.yaml  # Traveler Service (2 replicas)
│   ├── owner-deployment.yaml     # Owner Service (2 replicas)
│   ├── property-deployment.yaml  # Property Service (2 replicas)
│   ├── booking-deployment.yaml   # Booking Service (2 replicas)
│   └── ai-agent-deployment.yaml  # AI Agent Service (1 replica)
│
└── services/
    ├── mongodb-service.yaml      # MongoDB headless service
    ├── kafka-service.yaml        # Kafka headless service
    ├── zookeeper-service.yaml    # Zookeeper headless service
    ├── traveler-service.yaml     # Traveler NodePort (30001)
    ├── owner-service.yaml        # Owner NodePort (30002)
    ├── property-service.yaml     # Property NodePort (30003)
    ├── booking-service.yaml      # Booking NodePort (30004)
    └── ai-agent-service.yaml     # AI Agent NodePort (30000)
```

---

## Kubernetes Commands

### Viewing Resources:

```bash
# Get all resources
kubectl get all

# Get pods with more details
kubectl get pods -o wide

# Get services with endpoints
kubectl get svc

# Get deployments
kubectl get deployments

# Get statefulsets
kubectl get statefulsets

# Get configmaps
kubectl get configmaps

# Get secrets
kubectl get secrets

# Get persistent volumes
kubectl get pv

# Get persistent volume claims
kubectl get pvc
```

### Viewing Logs:

```bash
# View logs for a specific pod
kubectl logs <pod-name>

# Follow logs (like tail -f)
kubectl logs -f <pod-name>

# View logs for all pods of a deployment
kubectl logs -l app=traveler-service

# View previous pod logs (if pod crashed)
kubectl logs <pod-name> --previous
```

### Describing Resources:

```bash
# Describe pod (shows events, status, etc.)
kubectl describe pod <pod-name>

# Describe service
kubectl describe svc traveler-service

# Describe deployment
kubectl describe deployment traveler-service

# Describe statefulset
kubectl describe statefulset mongodb
```

### Executing Commands in Pods:

```bash
# Get shell access to pod
kubectl exec -it <pod-name> -- sh

# Execute single command
kubectl exec <pod-name> -- ls -la

# MongoDB shell
kubectl exec -it mongodb-0 -- mongosh

# View MongoDB databases
kubectl exec -it mongodb-0 -- mongosh --eval "show dbs"

# Kafka topics
kubectl exec -it kafka-0 -- kafka-topics --bootstrap-server localhost:9092 --list
```

### Port Forwarding:

```bash
# Forward local port to pod port
kubectl port-forward <pod-name> 3001:3001

# Forward to service
kubectl port-forward svc/traveler-service 3001:3001

# Access at: http://localhost:3001
```

### Scaling:

```bash
# Scale deployment to 3 replicas
kubectl scale deployment traveler-service --replicas=3

# Verify scaling
kubectl get deployments
```

### Updating Deployments:

```bash
# Update image
kubectl set image deployment/traveler-service traveler-service=airbnb-traveler-service:v2

# Rollout status
kubectl rollout status deployment/traveler-service

# Rollout history
kubectl rollout history deployment/traveler-service

# Rollback to previous version
kubectl rollout undo deployment/traveler-service
```

### Deleting Resources:

```bash
# Delete specific pod (will be recreated by deployment)
kubectl delete pod <pod-name>

# Delete deployment
kubectl delete deployment traveler-service

# Delete service
kubectl delete svc traveler-service

# Delete all resources in a file
kubectl delete -f k8s/deployments/traveler-deployment.yaml

# Delete all resources in a directory
kubectl delete -f k8s/deployments/

# Delete everything
kubectl delete all --all
```

---

## Troubleshooting

### Issue 1: Pods Stuck in Pending State

**Check:**
```bash
kubectl describe pod <pod-name>
```

**Common Causes:**
- Insufficient cluster resources
- PVC not bound
- Image pull errors

**Solutions:**
```bash
# Check PVC status
kubectl get pvc

# Check node resources
kubectl describe nodes

# Increase Minikube resources
minikube delete
minikube start --cpus=4 --memory=8192
```

### Issue 2: Pods in CrashLoopBackOff

**Check logs:**
```bash
kubectl logs <pod-name>
kubectl logs <pod-name> --previous
```

**Common Causes:**
- MongoDB/Kafka not ready
- Missing environment variables
- Application errors

**Solutions:**
```bash
# Check if dependencies are ready
kubectl get pods -l app=mongodb
kubectl get pods -l app=kafka

# Restart pod
kubectl delete pod <pod-name>
```

### Issue 3: Services Not Accessible

**Check service:**
```bash
kubectl get svc
kubectl describe svc traveler-service
```

**Check endpoints:**
```bash
kubectl get endpoints traveler-service
```

**Solutions:**
```bash
# For Minikube, use service URL
minikube service traveler-service --url

# Or port-forward
kubectl port-forward svc/traveler-service 3001:3001
```

### Issue 4: ImagePullBackOff Error

**Check:**
```bash
kubectl describe pod <pod-name>
```

**Cause:** Image not found in Minikube's Docker daemon

**Solution:**
```bash
# Use Minikube's Docker daemon
eval $(minikube docker-env)

# Rebuild images
cd services
docker build -t airbnb-traveler-service:latest -f traveler-service/Dockerfile .

# Verify image exists
docker images | grep airbnb
```

### Issue 5: MongoDB Connection Errors

**Check MongoDB pod:**
```bash
kubectl logs -l app=mongodb
kubectl exec -it mongodb-0 -- mongosh --eval "db.adminCommand('ping')"
```

**Solutions:**
```bash
# Restart MongoDB
kubectl delete pod mongodb-0

# Check MongoDB service
kubectl get svc mongodb-service
```

### Issue 6: Kafka Not Ready

**Check Kafka logs:**
```bash
kubectl logs -l app=kafka
kubectl logs -l app=zookeeper
```

**Solutions:**
```bash
# Kafka takes 1-2 minutes to start
kubectl wait --for=condition=ready pod -l app=kafka --timeout=300s

# Check Kafka is responsive
kubectl exec -it kafka-0 -- kafka-broker-api-versions --bootstrap-server localhost:9092
```

---

## Production Deployment

### AWS EKS (Elastic Kubernetes Service)

#### Prerequisites:
```bash
# Install AWS CLI
aws --version

# Install eksctl
eksctl version

# Configure AWS credentials
aws configure
```

#### Create EKS Cluster:
```bash
# Create cluster (takes 15-20 minutes)
eksctl create cluster \
  --name airbnb-cluster \
  --region us-east-1 \
  --nodegroup-name standard-workers \
  --node-type t3.medium \
  --nodes 3 \
  --nodes-min 2 \
  --nodes-max 4 \
  --managed

# Configure kubectl
aws eks update-kubeconfig --region us-east-1 --name airbnb-cluster
```

#### Build and Push Images to ECR:
```bash
# Create ECR repositories
aws ecr create-repository --repository-name airbnb-traveler-service
aws ecr create-repository --repository-name airbnb-owner-service
aws ecr create-repository --repository-name airbnb-property-service
aws ecr create-repository --repository-name airbnb-booking-service
aws ecr create-repository --repository-name airbnb-ai-agent-service

# Login to ECR
aws ecr get-login-password --region us-east-1 | docker login --username AWS --password-stdin <account-id>.dkr.ecr.us-east-1.amazonaws.com

# Tag and push images
docker tag airbnb-traveler-service:latest <account-id>.dkr.ecr.us-east-1.amazonaws.com/airbnb-traveler-service:latest
docker push <account-id>.dkr.ecr.us-east-1.amazonaws.com/airbnb-traveler-service:latest

# Repeat for all services
```

#### Update Deployment YAML:
Replace `image:` in deployment YAML files with ECR URLs:
```yaml
image: <account-id>.dkr.ecr.us-east-1.amazonaws.com/airbnb-traveler-service:latest
```

#### Deploy to EKS:
```bash
# Deploy everything
kubectl apply -f k8s/configmaps/
kubectl create secret generic app-secrets --from-literal=SESSION_SECRET=xxx --from-literal=OPENAI_API_KEY=xxx
kubectl apply -f k8s/volumes/
kubectl apply -f k8s/statefulsets/
kubectl apply -f k8s/services/
kubectl apply -f k8s/deployments/

# Wait for pods
kubectl get pods --watch
```

#### Access Services (LoadBalancer):
Change `type: NodePort` to `type: LoadBalancer` in service YAML files for external access:
```yaml
spec:
  type: LoadBalancer  # Changed from NodePort
```

Then get external IPs:
```bash
kubectl get svc
```

---

## Monitoring & Logging

### View All Pod Logs:
```bash
# Stream logs from all pods
kubectl logs -f -l app=traveler-service

# View logs from last hour
kubectl logs --since=1h -l app=traveler-service
```

### Resource Usage:
```bash
# Install metrics-server (Minikube)
minikube addons enable metrics-server

# View resource usage
kubectl top nodes
kubectl top pods
```

### Health Checks:
```bash
# Check pod health status
kubectl get pods

# Describe pod to see health check results
kubectl describe pod <pod-name>
```

---

## Autoscaling

### Horizontal Pod Autoscaler:

```bash
# Create HPA based on CPU usage
kubectl autoscale deployment traveler-service --cpu-percent=70 --min=2 --max=10

# View HPA status
kubectl get hpa

# Describe HPA
kubectl describe hpa traveler-service
```

### HPA YAML (Alternative):
```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: traveler-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: traveler-service
  minReplicas: 2
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

---

## Clean Up

### Minikube:
```bash
# Delete all resources
kubectl delete all --all
kubectl delete pvc --all
kubectl delete configmap --all
kubectl delete secret app-secrets

# Or delete entire Minikube cluster
minikube delete
```

### EKS:
```bash
# Delete all Kubernetes resources
kubectl delete all --all
kubectl delete pvc --all

# Delete EKS cluster
eksctl delete cluster --name airbnb-cluster --region us-east-1
```

---

## Benefits of Kubernetes

### High Availability:
- ✅ **Multiple Replicas** - 2 replicas per microservice
- ✅ **Self-Healing** - Automatic pod restarts on failure
- ✅ **Load Balancing** - Traffic distributed across pods

### Scalability:
- ✅ **Horizontal Scaling** - Add/remove pods based on load
- ✅ **Autoscaling** - Automatic scaling with HPA
- ✅ **Resource Limits** - Prevent resource exhaustion

### Reliability:
- ✅ **Health Checks** - Liveness and readiness probes
- ✅ **Rolling Updates** - Zero-downtime deployments
- ✅ **Rollback** - Easy rollback to previous versions

### Portability:
- ✅ **Cloud Agnostic** - Works on AWS, GCP, Azure
- ✅ **Local Development** - Minikube for testing
- ✅ **Consistent Environment** - Same YAML everywhere

---

## Next Steps

With Kubernetes deployment complete, you can now:

1. ✅ **Set Up CI/CD Pipeline**
   - GitHub Actions / Jenkins
   - Automated builds and deployments
   - Integration tests

2. ✅ **Implement Monitoring**
   - Prometheus + Grafana
   - Application metrics
   - Alerting

3. ✅ **Add Service Mesh**
   - Istio or Linkerd
   - Advanced traffic management
   - Observability

4. ✅ **Configure Ingress**
   - NGINX Ingress Controller
   - Single entry point for all services
   - TLS/SSL termination

---

## Lab 2 Part 5 Requirements ✅

- ✅ **ConfigMaps Created** - Environment configuration
- ✅ **Secrets Created** - Secure credential storage
- ✅ **StatefulSets** - MongoDB, Kafka, Zookeeper
- ✅ **Deployments** - All 5 microservices
- ✅ **Services** - Internal and external networking
- ✅ **PersistentVolumes** - Data persistence
- ✅ **Health Checks** - Liveness and readiness probes
- ✅ **Scaling** - Multiple replicas for high availability
- ✅ **Documentation** - Complete setup and troubleshooting guide

---

**Status:** Lab 2 Part 5 COMPLETE ✅
**Platform:** Kubernetes (Minikube / AWS EKS / GCP GKE / Azure AKS)
**Next:** Performance Testing with JMeter (Part 7) or AWS Production Deployment (Part 6)
**Last Updated:** November 19, 2025
