## Problem

Adding layers to a network shouldn't make it worse: in principle the extra layers could just learn the identity and copy a shallower network. In practice it does get worse. A 56-layer plain CNN on CIFAR-10 has higher *training* error than a 20-layer one, so this isn't overfitting. The authors call it the **degradation problem**: very deep plain networks are simply hard to optimize.

## Core idea

Instead of asking a few stacked layers to learn the mapping $H(x)$ directly, ask them to learn the residual $F(x) = H(x) - x$ and add $x$ back through a shortcut connection. If the identity is close to optimal, pushing $F$ towards zero is much easier than making several nonlinear layers behave like an identity. With this one change they train 152-layer networks that keep improving as they get deeper.

## Key equation / diagram

A residual block computes

$$
\mathbf{y} = \mathcal{F}(\mathbf{x}, \{W_i\}) + \mathbf{x}
$$

where $\mathcal{F}$ is usually two $3\times3$ convolutions with batch norm, e.g. $\mathcal{F} = W_2\,\sigma(W_1 \mathbf{x})$ with $\sigma$ = ReLU. When the shapes don't match (downsampling or more channels), the shortcut becomes a $1\times1$ convolution: $\mathbf{y} = \mathcal{F}(\mathbf{x}, \{W_i\}) + W_s \mathbf{x}$.

```
x --+--> conv3x3 -> BN -> ReLU -> conv3x3 -> BN --> (+) --> ReLU --> y
    |                                                ^
    +------------------- identity -------------------+
```

ResNet-50/101/152 use a *bottleneck* block instead: $1\times1$ (reduce channels) → $3\times3$ → $1\times1$ (restore channels), which keeps the compute manageable at that depth.

Why this helps optimization only clicked for me after reading the follow-up paper (He et al., 2016), which moves the ReLU so the shortcut is a pure identity. Then unrolling from block $l$ to block $L$ gives $x_L = x_l + \sum_{i=l}^{L-1} \mathcal{F}(x_i, W_i)$, and the gradient is

$$
\frac{\partial \mathcal{L}}{\partial x_l} = \frac{\partial \mathcal{L}}{\partial x_L}\left(1 + \frac{\partial}{\partial x_l}\sum_{i=l}^{L-1}\mathcal{F}(x_i, W_i)\right)
$$

The $1$ means part of the gradient reaches early layers directly, however deep the network is.

## What I didn't understand

- If batch norm already keeps the forward and backward signals healthy (they check this), *why* are deep plain networks hard to optimize? The paper guesses they may have "exponentially low convergence rates" but leaves it open, and I don't have a good answer yet.
- The three shortcut options (A: zero-padding, B: projections only when shapes change, C: projections everywhere) perform almost the same. I expected C to help more, since it adds parameters.
- Why put the ReLU *after* the addition? Then the path between blocks isn't a pure identity, which seems to weaken their own argument. The follow-up's pre-activation version fixes this and does better on very deep networks, so I want to understand why the original still works so well.

## Connections

Builds on: [[vgg|VGG]], [[batchnorm|Batch Normalization]], [[highway-networks|Highway Networks]]. Used in: [[transformer|Transformer]], [[ddpm|DDPM]].

Residual connections show up almost everywhere afterwards: every Transformer sub-layer is wrapped in one, and the U-Net in DDPM is built from residual blocks.
