# Task 11: Prime Numbers in a Range
# Accept two numbers and print all prime numbers between them.

start = int(input("Enter start: "))
end = int(input("Enter end: "))

print("Prime numbers:")
for num in range(start, end + 1):
    is_prime = True
    if num < 2:
        is_prime = False
    else:
        for i in range(2, num):
            if num % i == 0:
                is_prime = False
    if is_prime:
        print(num, end=" ")
print()
