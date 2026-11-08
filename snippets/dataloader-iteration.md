A `DataLoader(dataset, batch_size=1, shuffle=False, ...)` is an iterable that can build batches on request.

Requesting always involves creating an iterator, which, if `shuffle = True`, generates a single permutation of indices from `0` to `len(dataset) - 1` and returns batches of size `batch_size` in the order given by the generated permutation. If `shuffle = False`, the order is simply `0, 1, 2, ...`

If `batch_size` doesn't divide `len(dataset)`, the last batch will include the remainder and be shorter than `batch_size`. Setting `drop_last = True` discards it.

You should remember three ways to request batches.

## Manual

```python
iterator = iter(train_dataloader)
X, y = next(iterator)
```

Often used for inspecting batches. Interestingly, `next(iterator)` returns not a batch of pairs, but a pair of batches, thus the assignment `X, y = ...`

## Looping through the DataLoader

```python
for X, y in train_dataloader:
    ...
```

Useful shortcut. Basically `for` creates one iterator and calls next over and over again until `StopIteration`, which means no more batches left.

## Looping with a counter

```python
for i, (X, y) in enumerate(train_dataloader):
    ...
```

Similar to looping through a DataLoader, but `i` keeps track of the batch index. Useful for logging, gradient accumulation, and early stopping.
