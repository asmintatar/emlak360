from locust import HttpUser, task, between

class EmlakUser(HttpUser):
    wait_time = between(1, 2)

    @task
    def ilanlar(self):
        self.client.get("/api/listings")