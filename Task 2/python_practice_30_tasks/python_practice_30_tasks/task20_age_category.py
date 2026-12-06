# Task 20: Age Category
# Take age and display: Below 5 -> Infant; 5-12 -> Child;
# 13-17 -> Teenager; 18-59 -> Adult; 60+ -> Senior Citizen.

age = int(input("Enter your age: "))

if age < 5:
    print("Category: Infant")
elif age <= 12:
    print("Category: Child")
elif age <= 17:
    print("Category: Teenager")
elif age <= 59:
    print("Category: Adult")
else:
    print("Category: Senior Citizen")
