# Task 22: Number Classification
# Take N numbers and classify each as Prime, Perfect, Armstrong, or None.

n = int(input("Enter N: "))
numbers = input("Enter numbers: ").split()

prime_count = 0
perfect_count = 0
armstrong_count = 0
other_count = 0

for value in numbers:
    num = int(value)

    # Check Prime
    is_prime = True
    if num < 2:
        is_prime = False
    else:
        for i in range(2, num):
            if num % i == 0:
                is_prime = False

    # Check Perfect
    factor_sum = 0
    for i in range(1, num):
        if num % i == 0:
            factor_sum += i
    is_perfect = factor_sum == num and num > 0

    # Check Armstrong
    temp = num
    digit_sum = 0
    num_digits = len(str(num))
    while temp > 0:
        digit = temp % 10
        digit_sum += digit ** num_digits
        temp = temp // 10
    is_armstrong = digit_sum == num

    if is_prime:
        print(num, "-> Prime")
        prime_count += 1
    elif is_perfect:
        print(num, "-> Perfect")
        perfect_count += 1
    elif is_armstrong:
        print(num, "-> Armstrong")
        armstrong_count += 1
    else:
        print(num, "-> None")
        other_count += 1

print("Prime numbers:", prime_count)
print("Perfect numbers:", perfect_count)
print("Armstrong numbers:", armstrong_count)
print("Others:", other_count)
