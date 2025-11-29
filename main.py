import streamlit as st
import torch
from tokenizer import encode, decode, vocab_size
from model import GPTMini

# -------------------------------
# App Configuration
# -------------------------------
st.set_page_config(
    page_title="Mini GPT Text Generator",
    page_icon="✨",
    layout="centered"
)

st.title("✨ Mini GPT Text Generator")
st.write("A small Transformer language model built using PyTorch.")

device = "cuda" if torch.cuda.is_available() else "cpu"

# -------------------------------
# Load Model
# -------------------------------
@st.cache_resource
def load_model():
    model = GPTMini(vocab_size)
    model.load_state_dict(torch.load("model.pth", map_location=device))
    model.to(device)
    model.eval()
    return model

model = load_model()

# -------------------------------
# Generate Text Function
# -------------------------------
def generate_text(prompt, max_new_tokens=200):
    idx = torch.tensor([encode(prompt)], dtype=torch.long).to(device)

    for _ in range(max_new_tokens):
        logits = model(idx)
        logits = logits[:, -1, :]         # last token
        probs = torch.softmax(logits, dim=-1)
        next_token = torch.multinomial(probs, num_samples=1)

        idx = torch.cat((idx, next_token), dim=1)

    return decode(idx[0].tolist())


# -------------------------------
# UI Sidebar (controls)
# -------------------------------
st.sidebar.header("⚙️ Settings")

max_tokens = st.sidebar.slider("Max New Tokens", 50, 500, 200)
st.sidebar.info(f"Running on: **{device.upper()}**")

# -------------------------------
# User Input
# -------------------------------
prompt = st.text_area("Enter your prompt here:", height=100)

if st.button("Generate Text"):
    if prompt.strip() == "":
        st.warning("Please enter a prompt.")
    else:
        with st.spinner("Generating…"):
            output = generate_text(prompt, max_new_tokens=max_tokens)
        st.success("Generated Text:")
        st.write(output)

# Footer
st.markdown("---")
st.caption("Built with ❤️ using PyTorch + Streamlit")
