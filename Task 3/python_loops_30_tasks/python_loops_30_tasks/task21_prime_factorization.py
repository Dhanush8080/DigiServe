# Task 21: Prime Factorization
# Accept a positive integer and find all its prime factors.

num = int(input("Enter number: "))

print("Prime factors:")
n = num
factor = 2
while n > 1:
    while n % factor == 0:
        print(factor, end=" ")
        n = n // factor
    factor += 1
print()
