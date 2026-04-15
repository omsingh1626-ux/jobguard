from google import genai

client = genai.Client(api_key="AIzaSyDGiP68tt5kv1TFOUCNPlaixkbXIGVVSXo")

models = client.models.list()

print("Supported Models:\n")

for model in models:
    print(model.name)