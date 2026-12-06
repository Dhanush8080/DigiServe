# Task 12: Count Prime and Non-Prime Numbers
# Take N numbers and count how many are prime and non-prime.

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()

prime_count = 0
non_prime_count = 0

for value in numbers:
    num = int(value)
    is_prime = True
    if num < 2:
        is_prime = False
    else:
        for i in range(2, num):
            if num % i == 0:
                is_prime = False

    if is_prime:
        prime_count += 1
    else:
        non_prime_count += 1

print("Prime numbers:", prime_count)
print("Non-prime numbers:", non_prime_count)
