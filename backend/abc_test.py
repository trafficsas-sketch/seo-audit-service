from fastapi import FastAPI

app = FastAPI()

@app.get("/abc")
def read_abc():
    return {"status": "IT WORKS!"}
